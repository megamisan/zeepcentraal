import { getCurrentScope, onScopeDispose, type Ref, watch } from 'vue'

declare global {
	interface Element {
		addEventListener(
			type:
				| 'pointerdown'
				| 'pointermove'
				| 'lostpointercapture'
				| 'pointerenter'
				| 'pointerleave',
			listener: (e: PointerEvent) => void,
			capture?: boolean,
		): void

		addEventListener(type: 'keydown', listener: (e: KeyboardEvent) => void): void

		addEventListener(type: 'focusin' | 'focusout', listener: (e: FocusEvent) => void): void
	}
}

type EnterLeaveEvents<T> = {
	enter: (e: T) => void
	leave: (e: T) => void
}
type KeyboardOptions = {
	label: string
	step: number
	smallStep?: number
	bigStep?: number
	slider?: {
		min: number | bigint
		max: number | bigint
		value: Readonly<Ref<number | bigint>>
		orientation?: 'horizontal' | 'vertical'
	}
}

export type PointerCaptureOptions = {
	dX: number
	dY: number
	keyboard?: KeyboardOptions
	hover?: EnterLeaveEvents<PointerEvent>
	focus?: EnterLeaveEvents<FocusEvent>
}

const steps: Record<string, [number, number]> = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
}

/**
 * Base class to handle pointer capture in an SVG.
 *
 * Takes an element to listen on and an element which is the zero, in the same SVG.
 * The SVG must keep a valid viewBox with positive dimensions throughout its lifetime.
 * Uses a fixed offset from the element's top left corner.
 * Optional hover and focus, enter and leave callbacks receive pointer and focus enter
 * and leave events respectively.
 * Keyboard support is enabled by providing a label and a step in SVG units.
 */
export abstract class PointerCaptureHandler {
	private offsetX: number = 0
	private offsetY: number = 0
	private pointerId: number | undefined
	private readonly root: SVGSVGElement
	private readonly dX: number
	private readonly dY: number
	protected width: number
	protected height: number
	protected constructor(
		private readonly el: Element,
		private readonly refEl: Element,
		options: PointerCaptureOptions,
	) {
		const root = el.closest<SVGSVGElement>('svg')
		if (!root) {
			throw new Error('Broken template, cannot find parent svg element.')
		}
		if (refEl.closest('svg') !== root) {
			throw new Error('Broken template, reference element must belong to the same svg.')
		}
		const { width, height } = root.viewBox.baseVal
		if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
			throw new Error('Broken template, parent svg must have a valid viewBox.')
		}
		this.root = root
		this.width = width
		this.height = height
		this.dX = options.dX
		this.dY = options.dY
		const sizeObserver = new MutationObserver(this.updateSize.bind(this))
		sizeObserver.observe(root, { attributes: true, attributeFilter: ['viewBox'] })
		if (getCurrentScope()) onScopeDispose(() => sizeObserver.disconnect())
		// Chromium applies touch-action to the SVG viewport, not its individual shapes.
		root.classList.add('touch-none')
		el.addEventListener('pointerdown', this.handlePointerDown.bind(this))
		el.addEventListener('pointermove', this.handlePointerMove.bind(this))
		el.addEventListener('lostpointercapture', this.handleLostCapture.bind(this))
		if (options.hover) {
			el.addEventListener('pointerenter', options.hover.enter)
			el.addEventListener('pointerleave', options.hover.leave)
		}
		if (options.focus) {
			el.addEventListener('focusin', options.focus.enter)
			el.addEventListener('focusout', options.focus.leave)
		}
		if (options.keyboard) {
			el.setAttribute('tabindex', '0')
			const slider = options.keyboard.slider
			if (slider) {
				el.setAttribute('role', 'slider')
				el.setAttribute('aria-valuemin', String(slider.min))
				el.setAttribute('aria-valuemax', String(slider.max))
				if (slider.orientation) el.setAttribute('aria-orientation', slider.orientation)
				watch(slider.value, (value) => el.setAttribute('aria-valuenow', String(value)), {
					immediate: true,
					flush: 'sync',
				})
			} else {
				el.setAttribute('role', 'group')
			}
			el.setAttribute('aria-label', options.keyboard.label)
			el.addEventListener('keydown', this.handleKeyDown.bind(this, options.keyboard))
		}
	}

	private updateSize(): void {
		const { width, height } = this.root.viewBox.baseVal
		this.width = width
		this.height = height
	}

	protected getRatio(): [number, number] {
		const rect = this.root.getBoundingClientRect()
		const xRatio = this.width / rect.width
		const yRatio = this.height / rect.height
		return [xRatio, yRatio]
	}

	public releaseCapture(): void {
		const pointerId = this.pointerId
		if (pointerId === undefined) return
		this.pointerId = undefined
		if (this.el.hasPointerCapture(pointerId)) this.el.releasePointerCapture(pointerId)
		this.exitCapture()
	}

	private handlePointerDown(e: PointerEvent) {
		if (this.pointerId !== undefined) return
		if (e.button !== 0 && e.pointerType === 'mouse') return
		const [xRatio, yRatio] = this.getRatio()
		const rect = this.el.getBoundingClientRect()
		const dX = this.dX / xRatio
		this.offsetX = e.clientX - rect.left - dX
		const dY = this.dY / yRatio
		this.offsetY = e.clientY - rect.top - dY
		this.el.setPointerCapture(e.pointerId)
		this.pointerId = e.pointerId
		this.enterCapture()
	}

	private handlePointerMove(e: PointerEvent) {
		if (e.pointerId !== this.pointerId) return
		const rect = this.refEl.getBoundingClientRect()
		const x = e.clientX - rect.left - this.offsetX
		const y = e.clientY - rect.top - this.offsetY
		const [xRatio, yRatio] = this.getRatio()
		this.applyPosition(x * xRatio, y * yRatio)
	}

	private handleLostCapture(e: PointerEvent) {
		if (e.pointerId !== this.pointerId) return
		this.pointerId = undefined
		this.exitCapture()
	}

	private handleKeyDown(options: KeyboardOptions, e: KeyboardEvent): void {
		const delta = steps[e.key]
		if (!delta) return
		let step = options.step
		if (e.altKey) {
			step = options.smallStep ?? step
		} else if (e.shiftKey) {
			step = options.bigStep ?? step
		}
		e.preventDefault()
		this.applyKeyboardStep(delta[0] * step, delta[1] * step)
	}

	protected applyKeyboardStep(dx: number, dy: number): void {
		const rect = this.el.getBoundingClientRect()
		const origin = this.refEl.getBoundingClientRect()
		const [xRatio, yRatio] = this.getRatio()
		this.applyPosition(
			(rect.left + rect.width / 2 - origin.left) * xRatio + dx,
			(rect.top + rect.height / 2 - origin.top) * yRatio + dy,
		)
	}

	protected abstract enterCapture(): void

	protected abstract applyPosition(dX: number, dY: number): void

	protected abstract exitCapture(): void
}

export function useHover<T>(prop: Ref<T | undefined>, value: T): EnterLeaveEvents<PointerEvent> {
	return {
		enter() {
			prop.value = value
		},
		leave() {
			if (prop.value === value) {
				prop.value = undefined
			}
		},
	}
}

export function useFocus<T>(prop: Ref<T | undefined>, value: T): EnterLeaveEvents<FocusEvent> {
	return {
		enter() {
			prop.value = value
		},
		leave() {
			if (prop.value === value) {
				prop.value = undefined
			}
		},
	}
}

export type AnimatedPointerHandlerOptions<HandleType> = {
	value: HandleType
	keyboard?: PointerCaptureOptions['keyboard']
	grabRef?: Ref<HandleType | undefined>
	hoverRef?: Ref<HandleType | undefined>
	focusRef?: Ref<HandleType | undefined>
}

function makeAnimatedOptions<HandleType>(
	el: Element,
	options: AnimatedPointerHandlerOptions<HandleType>,
) {
	const width = Number(el.getAttribute('width'))
	const height = Number(el.getAttribute('height'))
	if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
		throw new Error('Broken template, missing size attributes on handle element')
	}
	const baseOptions: PointerCaptureOptions = {
		dX: width / 2,
		dY: height / 2,
	}
	if (options.hoverRef) {
		baseOptions.hover = useHover<HandleType>(options.hoverRef, options.value)
	}
	if (options.focusRef) {
		baseOptions.focus = useFocus<HandleType>(options.focusRef, options.value)
	}
	if (options.keyboard) {
		baseOptions.keyboard = options.keyboard
	}
	return baseOptions
}

export abstract class AnimatedPointerCaptureHandler<HandleType> extends PointerCaptureHandler {
	private readonly value: HandleType
	private readonly grabRef: Ref<HandleType | undefined>

	protected constructor(
		el: Element,
		refEl: Element,
		options: AnimatedPointerHandlerOptions<HandleType>,
	) {
		super(el, refEl, makeAnimatedOptions(el, options))
		this.value = options.value
		this.grabRef = options.grabRef ?? ref<HandleType>()
	}

	protected enterCapture(): void {
		this.grabRef.value = this.value
	}

	protected exitCapture() {
		if (this.grabRef.value === this.value) {
			this.grabRef.value = undefined
		}
	}

	protected clamp(value: number, size: number): number {
		const halfSize = size / 2
		return Math.max(-halfSize, Math.min(halfSize, value))
	}

	protected normalizeAngle(value: number): number {
		const result = value % 360
		return result < 0 ? result + 360 : result || 0
	}

	protected normalizeSignedAngle(value: number): number {
		const result = this.normalizeAngle(value)
		return result > 180 ? result - 360 : result
	}

	protected clampPitchAngle(value: number): number {
		return Math.max(-90, Math.min(90, value))
	}
}

export type AnimatedTranslatePointerHandlerOptions<HandleType> =
	AnimatedPointerHandlerOptions<HandleType> & {
		xRef: Ref<number>
		yRef: Ref<number>
	}

export abstract class AnimatedTranslatePointerCaptureHandler<
	HandleType,
> extends AnimatedPointerCaptureHandler<HandleType> {
	private readonly x: Ref<number>
	private readonly y: Ref<number>

	protected constructor(
		el: Element,
		refEl: Element,
		options: AnimatedTranslatePointerHandlerOptions<HandleType>,
	) {
		super(el, refEl, options)
		this.x = options.xRef
		this.y = options.yRef
	}

	protected applyPosition(x: number, y: number): void {
		this.x.value = this.clamp(x, this.width)
		this.y.value = this.clamp(-y, this.height)
	}

	protected override applyKeyboardStep(dx: number, dy: number) {
		if (dx) {
			this.x.value = this.clamp(this.x.value + dx, this.width)
		}
		if (dy) {
			this.y.value = this.clamp(this.y.value - dy, this.height)
		}
	}
}

export type AnimatedRotatePointerHandlerOptions<HandleType> =
	AnimatedPointerHandlerOptions<HandleType> & {
		aRef: Ref<number>
		aOffset?: number
		angleRange?: '0..360' | '-180..180' | '-90..90'
	}

export abstract class AnimatedRotatePointerCaptureHandler<
	HandleType,
> extends AnimatedPointerCaptureHandler<HandleType> {
	private readonly a: Ref<number>
	private readonly offset: number
	private readonly normalizeRotation: (angle: number) => number
	private readonly angleFromPosition: (x: number, y: number) => number

	protected constructor(
		el: Element,
		refEl: Element,
		options: AnimatedRotatePointerHandlerOptions<HandleType>,
	) {
		super(el, refEl, options)
		this.a = options.aRef
		this.offset = options.aOffset ?? 0
		switch (options.angleRange) {
			case '-90..90':
				this.normalizeRotation = this.clampPitchAngle.bind(this)
				this.angleFromPosition = this.limitedAngleFromPosition.bind(this)
				break
			case '-180..180':
				this.normalizeRotation = this.normalizeSignedAngle.bind(this)
				this.angleFromPosition = this.standardAngleFromPosition.bind(this)
				break
			default:
				this.normalizeRotation = this.normalizeAngle.bind(this)
				this.angleFromPosition = this.standardAngleFromPosition.bind(this)
		}
	}

	protected standardAngleFromPosition(x: number, y: number): number {
		return (Math.atan2(y, x) * 180) / Math.PI
	}

	protected limitedAngleFromPosition(x: number, y: number): number {
		return (Math.atan2(y, Math.abs(x)) * 180) / Math.PI
	}

	protected applyPosition(x: number, y: number): void {
		if (x === 0 && y === 0) return
		this.a.value = this.normalizeRotation(this.angleFromPosition(x, y) + this.offset)
	}

	protected override applyKeyboardStep(dx: number, dy: number) {
		const step = dx || -dy
		if (step) {
			this.a.value = this.normalizeRotation(this.a.value + step)
		}
	}
}
