import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { effectScope, shallowRef } from 'vue'

import {
	AnimatedPointerCaptureHandler,
	type AnimatedPointerHandlerOptions,
	AnimatedRotatePointerCaptureHandler,
	type AnimatedRotatePointerHandlerOptions,
	AnimatedTranslatePointerCaptureHandler,
	type AnimatedTranslatePointerHandlerOptions,
	PointerCaptureHandler,
	type PointerCaptureOptions,
} from '../../app/utils/svgPointerCapture'

class TestHandler extends PointerCaptureHandler {
	enter = vi.fn<() => void>()
	exit = vi.fn<() => void>()
	position = vi.fn<(x: number, y: number) => void>()

	constructor(el: Element, zero: Element, options: PointerCaptureOptions) {
		super(el, zero, options)
	}

	protected enterCapture() {
		this.enter()
	}

	protected exitCapture() {
		this.exit()
	}

	protected applyPosition(x: number, y: number) {
		this.position(x, y)
	}

	getSize(): [number, number] {
		return [this.width, this.height]
	}
}

class TestAnimatedHandler extends AnimatedPointerCaptureHandler<string> {
	position = vi.fn<(x: number, y: number) => void>()

	constructor(el: Element, zero: Element, options: AnimatedPointerHandlerOptions<string>) {
		super(el, zero, options)
	}

	protected applyPosition(x: number, y: number): void {
		this.position(x, y)
	}

	clampValue(value: number, size: number): number {
		return this.clamp(value, size)
	}

	normalize(value: number): number {
		return this.normalizeAngle(value)
	}
}

class TestTranslateHandler extends AnimatedTranslatePointerCaptureHandler<string> {
	constructor(
		el: Element,
		zero: Element,
		options: AnimatedTranslatePointerHandlerOptions<string>,
	) {
		super(el, zero, options)
	}
}

class TestRotateHandler extends AnimatedRotatePointerCaptureHandler<string> {
	constructor(el: Element, zero: Element, options: AnimatedRotatePointerHandlerOptions<string>) {
		super(el, zero, options)
	}
}

const observers: TestMutationObserver[] = []

class TestMutationObserver {
	private pending = false
	observe = vi.fn()
	disconnect = vi.fn()

	constructor(private readonly callback: () => void) {
		observers.push(this)
	}

	queue() {
		this.pending = true
	}

	flush() {
		if (!this.pending) return
		this.pending = false
		this.callback()
	}
}

function lastObserver(): TestMutationObserver {
	const observer = observers.at(-1)
	if (!observer) throw new Error('Missing SVG size observer')
	return observer
}

function fixture(renderedWidth = 200, renderedHeight = 100) {
	const root = {
		classList: { add: vi.fn() },
		getAttribute: vi.fn((name: string) => ({ width: '800', height: '400' })[name]),
		viewBox: { baseVal: { width: 400, height: 200 } },
		getBoundingClientRect: () => ({ width: renderedWidth, height: renderedHeight }),
		closest: () => root,
	}
	const setPointerCapture = vi.fn<(pointerId: number) => void>()
	const hasPointerCapture = vi.fn<(pointerId: number) => boolean>().mockReturnValue(true)
	const releasePointerCapture = vi.fn<(pointerId: number) => void>()
	const target = Object.assign(new EventTarget(), {
		closest: () => root,
		getAttribute: vi.fn((name: string): string | null => {
			const attributes: Record<string, string> = { width: '20', height: '12' }
			return attributes[name] ?? null
		}),
		getBoundingClientRect: () => ({ left: 110, top: 60, width: 10, height: 6 }),
		setAttribute: vi.fn<(name: string, value: string) => void>(),
		hasAttribute: vi.fn<(name: string) => boolean>().mockReturnValue(false),
		setPointerCapture,
		hasPointerCapture,
		releasePointerCapture,
	})
	const zero = {
		closest: () => root,
		getBoundingClientRect: () => ({ left: 100, top: 50 }),
	}
	return {
		root,
		target,
		el: target as unknown as Element,
		zero: zero as unknown as Element,
	}
}

function pointer(target: EventTarget, type: string, values: Partial<PointerEvent> = {}) {
	target.dispatchEvent(
		Object.assign(new Event(type), {
			clientX: 0,
			clientY: 0,
			pointerId: 7,
			pointerType: 'mouse',
			button: 0,
			...values,
		}),
	)
}

function key(target: EventTarget, name: string, modifiers: Partial<KeyboardEvent> = {}) {
	const event = Object.assign(new Event('keydown', { cancelable: true }), {
		key: name,
		...modifiers,
	})
	target.dispatchEvent(event)
	return event
}

beforeEach(() => {
	observers.length = 0
	vi.stubGlobal('MutationObserver', TestMutationObserver)
})

afterEach(() => {
	vi.unstubAllGlobals()
})

describe('pointer capture handler', () => {
	test('captures the pointer and scales positions relative to the reference and grab offset', () => {
		const { target, el, zero, root } = fixture()
		const handler = new TestHandler(el, zero, { dX: 10, dY: 6 })
		expect(root.classList.add).toHaveBeenCalledWith('touch-none')
		pointer(target, 'pointermove', { clientX: 140, clientY: 80 })
		expect(handler.position).not.toHaveBeenCalled()

		pointer(target, 'pointerdown', { clientX: 118, clientY: 65 })
		expect(target.setPointerCapture).toHaveBeenCalledWith(7)
		expect(handler.enter).toHaveBeenCalledOnce()

		pointer(target, 'pointermove', { clientX: 140, clientY: 80 })
		expect(handler.position).toHaveBeenLastCalledWith(74, 56)

		pointer(target, 'lostpointercapture')
		expect(handler.exit).toHaveBeenCalledOnce()
		pointer(target, 'pointermove', { clientX: 150, clientY: 90 })
		expect(handler.position).toHaveBeenCalledOnce()
	})

	test('supports independent horizontal and vertical CSS scaling', () => {
		const { target, el, zero } = fixture(100, 100)
		const handler = new TestHandler(el, zero, { dX: 8, dY: 6 })
		pointer(target, 'pointerdown', { clientX: 112, clientY: 63 })
		pointer(target, 'pointermove', { clientX: 130, clientY: 70 })
		expect(handler.position).toHaveBeenCalledWith(120, 40)
	})

	test('uses viewBox dimensions rather than SVG attributes and follows viewBox changes', () => {
		const { target, el, zero, root } = fixture()
		const handler = new TestHandler(el, zero, { dX: 0, dY: 0 })
		const observer = lastObserver()
		expect(observer.observe).toHaveBeenCalledWith(root, {
			attributes: true,
			attributeFilter: ['viewBox'],
		})
		expect(handler.getSize()).toEqual([400, 200])
		root.viewBox.baseVal.width = 200
		root.viewBox.baseVal.height = 400
		observer.queue()
		observer.flush()
		pointer(target, 'pointerdown', { clientX: 110, clientY: 60 })
		pointer(target, 'pointermove', { clientX: 130, clientY: 70 })
		expect(handler.position).toHaveBeenCalledWith(30, 80)
		root.viewBox.baseVal.width = 300
		root.viewBox.baseVal.height = 100
		observer.queue()
		observer.flush()
		pointer(target, 'pointermove', { clientX: 130, clientY: 70 })
		expect(handler.position).toHaveBeenLastCalledWith(45, 20)
		root.viewBox.baseVal.width = 600
		root.viewBox.baseVal.height = 200
		observer.queue()
		observer.flush()
		expect(handler.getSize()).toEqual([600, 200])
		expect(root.getAttribute).not.toHaveBeenCalled()
	})

	test('recalculates the ratio when only the rendered SVG size changes', () => {
		const { target, el, zero, root } = fixture()
		const handler = new TestHandler(el, zero, { dX: 0, dY: 0 })
		pointer(target, 'pointerdown', { clientX: 110, clientY: 60 })
		root.getBoundingClientRect = () => ({ width: 100, height: 200 })
		pointer(target, 'pointermove', { clientX: 130, clientY: 70 })
		expect(handler.position).toHaveBeenCalledWith(120, 20)
		expect(root.getAttribute).not.toHaveBeenCalled()
	})

	test('disconnects its size observer when the Vue scope is stopped', () => {
		const { el, zero } = fixture()
		const scope = effectScope()
		scope.run(() => new TestHandler(el, zero, { dX: 0, dY: 0 }))
		const observer = lastObserver()
		scope.stop()
		expect(observer.disconnect).toHaveBeenCalledOnce()
	})

	test('keeps the initial fractional animated handle size', () => {
		const { target, el, zero } = fixture()
		target.getAttribute.mockImplementation((name: string) => {
			const attributes: Record<string, string> = { width: '22.5', height: '12.5' }
			return attributes[name] ?? null
		})
		const handler = new TestAnimatedHandler(el, zero, {
			value: 'handle',
			grabRef: shallowRef(),
		})
		target.getAttribute.mockImplementation((name: string) => {
			const attributes: Record<string, string> = { width: '40', height: '20' }
			return attributes[name] ?? null
		})
		pointer(target, 'pointerdown', { clientX: 115, clientY: 63 })
		pointer(target, 'pointermove', { clientX: 140, clientY: 80 })
		expect(handler.position).toHaveBeenLastCalledWith(81.25, 60.25)
	})

	test('releases the active pointer immediately and permits a later capture', () => {
		const { target, el, zero } = fixture()
		const handler = new TestHandler(el, zero, { dX: 0, dY: 0 })
		handler.releaseCapture()
		expect(target.releasePointerCapture).not.toHaveBeenCalled()
		pointer(target, 'pointerdown', { pointerId: 7 })
		handler.releaseCapture()
		expect(target.hasPointerCapture).toHaveBeenCalledWith(7)
		expect(target.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(7)
		expect(handler.exit).toHaveBeenCalledOnce()
		pointer(target, 'pointermove', { pointerId: 7 })
		pointer(target, 'lostpointercapture', { pointerId: 7 })
		handler.releaseCapture()
		expect(handler.position).not.toHaveBeenCalled()
		expect(handler.exit).toHaveBeenCalledOnce()
		pointer(target, 'pointerdown', { pointerId: 8 })
		pointer(target, 'pointermove', { pointerId: 8 })
		expect(handler.position).toHaveBeenCalledOnce()
		pointer(target, 'lostpointercapture', { pointerId: 8 })
		expect(handler.exit).toHaveBeenCalledTimes(2)
	})

	test('ignores other pointers and releases even if native capture is already lost', () => {
		const { target, el, zero } = fixture()
		const handler = new TestHandler(el, zero, { dX: 0, dY: 0 })
		pointer(target, 'pointerdown', { pointerId: 7 })
		pointer(target, 'pointerdown', { pointerId: 8, pointerType: 'touch' })
		pointer(target, 'pointermove', { pointerId: 8 })
		pointer(target, 'lostpointercapture', { pointerId: 8 })
		expect(handler.enter).toHaveBeenCalledOnce()
		expect(handler.position).not.toHaveBeenCalled()
		expect(handler.exit).not.toHaveBeenCalled()
		target.hasPointerCapture.mockReturnValue(false)
		handler.releaseCapture()
		expect(target.releasePointerCapture).not.toHaveBeenCalled()
		expect(handler.exit).toHaveBeenCalledOnce()
	})

	test('registers both requested hover and focus callbacks', () => {
		const { target, el, zero } = fixture()
		const onEnter = vi.fn<(event: PointerEvent) => void>()
		const onLeave = vi.fn<(event: PointerEvent) => void>()
		const onFocus = vi.fn<(event: FocusEvent) => void>()
		const onBlur = vi.fn<(event: FocusEvent) => void>()
		new TestHandler(el, zero, {
			dX: 0,
			dY: 0,
			hover: { enter: onEnter, leave: onLeave },
			focus: { enter: onFocus, leave: onBlur },
		})
		const enterEvent = new Event('pointerenter')
		const leaveEvent = new Event('pointerleave')
		const focusEvent = new Event('focusin')
		const blurEvent = new Event('focusout')
		target.dispatchEvent(enterEvent)
		target.dispatchEvent(leaveEvent)
		target.dispatchEvent(focusEvent)
		target.dispatchEvent(blurEvent)
		expect(onEnter).toHaveBeenCalledExactlyOnceWith(enterEvent)
		expect(onLeave).toHaveBeenCalledExactlyOnceWith(leaveEvent)
		expect(onFocus).toHaveBeenCalledExactlyOnceWith(focusEvent)
		expect(onBlur).toHaveBeenCalledExactlyOnceWith(blurEvent)
	})

	test('does not register hover or focus callbacks when omitted', () => {
		const { target, el, zero } = fixture()
		const addEventListener = vi.spyOn(target, 'addEventListener')
		new TestHandler(el, zero, { dX: 0, dY: 0 })
		for (const type of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) {
			expect(addEventListener).not.toHaveBeenCalledWith(type, expect.anything())
		}
	})

	test('enables keyboard access and moves relative to the reference in SVG units', () => {
		const { target, el, zero } = fixture(100, 100)
		const handler = new TestHandler(el, zero, {
			dX: 0,
			dY: 0,
			keyboard: { label: 'Move handle', step: 5 },
		})
		expect(target.setAttribute).toHaveBeenCalledWith('tabindex', '0')
		expect(target.setAttribute).toHaveBeenCalledWith('role', 'group')
		expect(target.setAttribute).toHaveBeenCalledWith('aria-label', 'Move handle')
		const arrow = Object.assign(new Event('keydown', { cancelable: true }), { key: 'ArrowUp' })
		target.dispatchEvent(arrow)
		expect(arrow.defaultPrevented).toBe(true)
		expect(handler.position).toHaveBeenCalledWith(60, 21)
		const other = Object.assign(new Event('keydown', { cancelable: true }), { key: 'End' })
		target.dispatchEvent(other)
		expect(other.defaultPrevented).toBe(false)
		expect(handler.position).toHaveBeenCalledOnce()
	})

	test('uses configured keyboard steps', () => {
		const { target, el, zero } = fixture()
		const handler = new TestHandler(el, zero, {
			dX: 0,
			dY: 0,
			keyboard: { label: 'Move handle', step: 5, smallStep: 1, bigStep: 10 },
		})
		for (const [modifier, expected] of [
			['altKey', 31],
			['shiftKey', 40],
		] as const) {
			const event = Object.assign(new Event('keydown', { cancelable: true }), {
				key: 'ArrowRight',
				[modifier]: true,
			})
			target.dispatchEvent(event)
			expect(event.defaultPrevented).toBe(true)
			expect(handler.position).toHaveBeenLastCalledWith(expected, 26)
		}
	})

	test('falls back to the standard step for unspecified modifiers', () => {
		const { target, el, zero } = fixture()
		const handler = new TestHandler(el, zero, {
			dX: 0,
			dY: 0,
			keyboard: { label: 'Move handle', step: 5 },
		})
		key(target, 'ArrowRight', { altKey: true })
		expect(handler.position).toHaveBeenLastCalledWith(35, 26)
		key(target, 'ArrowRight', { shiftKey: true })
		expect(handler.position).toHaveBeenLastCalledWith(35, 26)
	})

	test('exposes and updates configured slider values until its scope ends', () => {
		const { target, el, zero } = fixture()
		const value = shallowRef(2n)
		const scope = effectScope()
		scope.run(() => {
			new TestHandler(el, zero, {
				dX: 0,
				dY: 0,
				keyboard: {
					label: 'Duration',
					step: 1,
					slider: { min: 1n, max: 9223372036854775807n, value, orientation: 'vertical' },
				},
			})
		})

		expect(target.setAttribute).toHaveBeenCalledWith('role', 'slider')
		expect(target.setAttribute).toHaveBeenCalledWith('aria-valuemin', '1')
		expect(target.setAttribute).toHaveBeenCalledWith('aria-valuemax', '9223372036854775807')
		expect(target.setAttribute).toHaveBeenCalledWith('aria-orientation', 'vertical')
		expect(target.setAttribute).toHaveBeenCalledWith('aria-valuenow', '2')
		value.value = 10n
		expect(target.setAttribute).toHaveBeenLastCalledWith('aria-valuenow', '10')
		scope.stop()
		value.value = 11n
		expect(target.setAttribute).toHaveBeenLastCalledWith('aria-valuenow', '10')
	})

	test('omits slider orientation when none is configured', () => {
		const { target, el, zero } = fixture()
		const scope = effectScope()
		scope.run(() => {
			new TestHandler(el, zero, {
				dX: 0,
				dY: 0,
				keyboard: {
					label: 'Angle',
					step: 1,
					slider: { min: 0, max: 360, value: shallowRef(0) },
				},
			})
		})
		expect(target.setAttribute).toHaveBeenCalledWith('role', 'slider')
		expect(target.setAttribute).not.toHaveBeenCalledWith('aria-orientation', expect.anything())
		scope.stop()
	})

	test('uses the group role even when a role was already present', () => {
		const { target, el, zero } = fixture()
		target.hasAttribute.mockImplementation((name) => name === 'role')
		new TestHandler(el, zero, {
			dX: 0,
			dY: 0,
			keyboard: { label: 'Rotate handle', step: 1 },
		})
		expect(target.setAttribute).toHaveBeenCalledWith('role', 'group')
	})

	test('leaves keyboard access disabled when not configured', () => {
		const { target, el, zero } = fixture()
		const handler = new TestHandler(el, zero, { dX: 0, dY: 0 })
		target.dispatchEvent(Object.assign(new Event('keydown'), { key: 'ArrowRight' }))
		expect(target.setAttribute).not.toHaveBeenCalled()
		expect(handler.position).not.toHaveBeenCalled()
	})

	test('ignores secondary mouse buttons but accepts touch', () => {
		const { target, el, zero } = fixture()
		const handler = new TestHandler(el, zero, { dX: 0, dY: 0 })
		pointer(target, 'pointerdown', { button: 2 })
		pointer(target, 'pointermove', { clientX: 10 })
		expect(handler.enter).not.toHaveBeenCalled()
		expect(handler.position).not.toHaveBeenCalled()
		pointer(target, 'pointerdown', { pointerType: 'touch', button: -1 })
		expect(handler.enter).toHaveBeenCalledOnce()
	})

	test('rejects elements without an SVG or a valid initial viewBox', () => {
		const { target, el, zero, root } = fixture()
		const addEventListener = vi.spyOn(target, 'addEventListener')
		target.closest = () => null as unknown as typeof root
		expect(() => new TestHandler(el, zero, { dX: 0, dY: 0 })).toThrow(
			'cannot find parent svg element',
		)
		target.closest = () => root
		root.viewBox.baseVal.width = 0
		expect(() => new TestHandler(el, zero, { dX: 0, dY: 0 })).toThrow(
			'parent svg must have a valid viewBox',
		)
		expect(addEventListener).not.toHaveBeenCalled()
	})

	test('accepts the SVG root itself as the reference', () => {
		const { el, root } = fixture()
		expect(
			() => new TestHandler(el, root as unknown as Element, { dX: 0, dY: 0 }),
		).not.toThrow()
	})

	test.each(['another SVG', 'a detached element', 'a nested SVG'])(
		'rejects a reference in %s without registering listeners',
		(reference) => {
			const { target, el, root } = fixture()
			const addEventListener = vi.spyOn(target, 'addEventListener')
			const otherRoot = { ...root }
			const zero = {
				closest: () => (reference === 'a detached element' ? null : otherRoot),
			}
			expect(() => new TestHandler(el, zero as unknown as Element, { dX: 0, dY: 0 })).toThrow(
				'reference element must belong to the same svg',
			)
			expect(addEventListener).not.toHaveBeenCalled()
		},
	)
})

describe('animated pointer capture handler', () => {
	test.each(['width', 'height'])('rejects a handle without its %s', (missing) => {
		const { target, el, zero } = fixture()
		target.getAttribute.mockImplementation((name) =>
			name === missing ? null : name === 'width' ? '20' : '12',
		)
		const addEventListener = vi.spyOn(target, 'addEventListener')
		expect(
			() =>
				new TestAnimatedHandler(el, zero, {
					value: 'move',
					focusRef: shallowRef(),
				}),
		).toThrow('missing size attributes on handle element')
		expect(addEventListener).not.toHaveBeenCalled()
	})

	test.each(['0', '-1', 'invalid', 'Infinity'])(
		'rejects an invalid handle dimension: %s',
		(value) => {
			const { target, el, zero } = fixture()
			target.getAttribute.mockImplementation((name) => (name === 'width' ? value : '12'))
			expect(
				() => new TestAnimatedHandler(el, zero, { value: 'move', focusRef: shallowRef() }),
			).toThrow('missing size attributes on handle element')
		},
	)

	test('shares grab, hover and focus without clearing another handle state', () => {
		const first = fixture()
		const second = fixture()
		const grab = shallowRef<string>()
		const hover = shallowRef<string>()
		const focus = shallowRef<string>()
		const options = {
			grabRef: grab,
			hoverRef: hover,
			focusRef: focus,
		}
		new TestAnimatedHandler(first.el, first.zero, { ...options, value: 'first' })
		const secondHandler = new TestAnimatedHandler(second.el, second.zero, {
			...options,
			value: 'second',
		})

		pointer(first.target, 'pointerdown', { pointerId: 7 })
		expect(grab.value).toBe('first')
		pointer(second.target, 'pointerdown', { pointerId: 8 })
		expect(grab.value).toBe('second')
		pointer(first.target, 'lostpointercapture', { pointerId: 7 })
		expect(grab.value).toBe('second')
		secondHandler.releaseCapture()
		expect(grab.value).toBeUndefined()

		for (const [enter, leave, state] of [
			['pointerenter', 'pointerleave', hover],
			['focusin', 'focusout', focus],
		] as const) {
			first.target.dispatchEvent(new Event(enter))
			expect(state.value).toBe('first')
			second.target.dispatchEvent(new Event(enter))
			expect(state.value).toBe('second')
			first.target.dispatchEvent(new Event(leave))
			expect(state.value).toBe('second')
			second.target.dispatchEvent(new Event(leave))
			expect(state.value).toBeUndefined()
		}
	})

	test('allows an omitted grab ref and hover ref', () => {
		const grab = shallowRef<string>()
		vi.stubGlobal('ref', () => grab)
		const { target, el, zero } = fixture()
		const handler = new TestAnimatedHandler(el, zero, {
			value: 'move',
			focusRef: shallowRef(),
		})
		pointer(target, 'pointerdown', { clientX: 115, clientY: 63 })
		expect(grab.value).toBe('move')
		pointer(target, 'pointermove', { clientX: 120, clientY: 63 })
		expect(handler.position).toHaveBeenCalledExactlyOnceWith(40, 26)
		handler.releaseCapture()
		expect(grab.value).toBeUndefined()
	})

	test('allows an omitted focus ref without disabling hover or capture', () => {
		const { target, el, zero } = fixture()
		const addEventListener = vi.spyOn(target, 'addEventListener')
		const grab = shallowRef<string>()
		const hover = shallowRef<string>()
		const handler = new TestAnimatedHandler(el, zero, {
			value: 'move',
			grabRef: grab,
			hoverRef: hover,
		})

		expect(addEventListener).not.toHaveBeenCalledWith('focusin', expect.anything())
		expect(addEventListener).not.toHaveBeenCalledWith('focusout', expect.anything())
		pointer(target, 'pointerenter')
		expect(hover.value).toBe('move')
		pointer(target, 'pointerdown')
		expect(grab.value).toBe('move')
		handler.releaseCapture()
		expect(grab.value).toBeUndefined()
	})

	test('forwards centered pointer coordinates and inherited keyboard movement to a direct subclass', () => {
		const { target, el, zero } = fixture(100, 100)
		const handler = new TestAnimatedHandler(el, zero, {
			value: 'move',
			grabRef: shallowRef(),
			focusRef: shallowRef(),
			keyboard: { label: 'Move', step: 5 },
		})
		pointer(target, 'pointerdown', { clientX: 112.5, clientY: 63 })
		pointer(target, 'pointermove', { clientX: 130, clientY: 70 })
		expect(handler.position).toHaveBeenLastCalledWith(120, 40)
		expect(key(target, 'ArrowRight').defaultPrevented).toBe(true)
		expect(handler.position).toHaveBeenLastCalledWith(65, 26)
		pointer(target, 'lostpointercapture')
		pointer(target, 'pointermove', { clientX: 140, clientY: 80 })
		expect(handler.position).toHaveBeenCalledTimes(2)
	})

	test('clamps positions to half the supplied dimension', () => {
		const { el, zero } = fixture()
		const handler = new TestAnimatedHandler(el, zero, {
			value: 'move',
			grabRef: shallowRef(),
			focusRef: shallowRef(),
		})
		expect([-300, -200, -50, 0, 50, 200, 300].map((x) => handler.clampValue(x, 400))).toEqual([
			-200, -200, -50, 0, 50, 200, 200,
		])
	})

	test('normalizes angles across multiple revolutions', () => {
		const { el, zero } = fixture()
		const handler = new TestAnimatedHandler(el, zero, {
			value: 'rotate',
			grabRef: shallowRef(),
			focusRef: shallowRef(),
		})
		expect(
			[-765, -360, -45, 0, 359, 360, 765].map((angle) => handler.normalize(angle)),
		).toEqual([315, 0, 315, 0, 359, 0, 45])
	})
})

describe('animated translate and rotate pointer handlers', () => {
	test('translates with grab offset and CSS scaling, clamps both axes, and stops on release', () => {
		const { target, el, zero } = fixture()
		const x = shallowRef(0)
		const y = shallowRef(0)
		const grab = shallowRef<string>()
		new TestTranslateHandler(el, zero, {
			value: 'move',
			xRef: x,
			yRef: y,
			grabRef: grab,
			focusRef: shallowRef(),
		})
		pointer(target, 'pointerdown', { clientX: 118, clientY: 65 })
		pointer(target, 'pointermove', { clientX: 140, clientY: 80 })
		expect([x.value, y.value]).toEqual([74, -56])
		pointer(target, 'pointermove', { clientX: 1000, clientY: -1000 })
		expect([x.value, y.value]).toEqual([200, 100])
		pointer(target, 'pointermove', { clientX: -1000, clientY: 1000 })
		expect([x.value, y.value]).toEqual([-200, -100])
		pointer(target, 'lostpointercapture')
		expect(grab.value).toBeUndefined()
		pointer(target, 'pointermove', { clientX: 140, clientY: 80 })
		expect([x.value, y.value]).toEqual([-200, -100])
	})

	test('moves the current translation by keyboard steps with upward Y and bounded axes', () => {
		const { target, el, zero } = fixture()
		const x = shallowRef(199)
		const y = shallowRef(-99)
		new TestTranslateHandler(el, zero, {
			value: 'move',
			xRef: x,
			yRef: y,
			grabRef: shallowRef(),
			focusRef: shallowRef(),
			keyboard: { label: 'Move', step: 5, smallStep: 2, bigStep: 10 },
		})
		expect(key(target, 'ArrowRight').defaultPrevented).toBe(true)
		expect([x.value, y.value]).toEqual([200, -99])
		key(target, 'ArrowUp')
		expect([x.value, y.value]).toEqual([200, -94])
		key(target, 'ArrowDown', { shiftKey: true })
		expect([x.value, y.value]).toEqual([200, -100])
		key(target, 'ArrowLeft', { altKey: true })
		expect([x.value, y.value]).toEqual([198, -100])
	})

	test('uses observed viewBox changes for keyboard movement limits', () => {
		const { target, el, zero, root } = fixture()
		const x = shallowRef(90)
		const y = shallowRef(-40)
		new TestTranslateHandler(el, zero, {
			value: 'move',
			xRef: x,
			yRef: y,
			grabRef: shallowRef(),
			keyboard: { label: 'Move', step: 5 },
		})
		root.viewBox.baseVal.width = 100
		root.viewBox.baseVal.height = 60
		lastObserver().queue()
		lastObserver().flush()
		key(target, 'ArrowRight')
		expect(x.value).toBe(50)
		root.viewBox.baseVal.height = 40
		lastObserver().queue()
		lastObserver().flush()
		key(target, 'ArrowDown')
		expect(y.value).toBe(-20)
	})

	test('rotates from scaled pointer positions with grab offset and wrapped angles', () => {
		const { target, el, zero } = fixture()
		const angle = shallowRef(0)
		new TestRotateHandler(el, zero, {
			value: 'rotate',
			aRef: angle,
			aOffset: 270,
			grabRef: shallowRef(),
			focusRef: shallowRef(),
		})
		pointer(target, 'pointerdown', { clientX: 118, clientY: 65 })
		for (const [clientX, clientY, expected] of [
			[153, 52, 270],
			[103, 102, 0],
			[53, 52, 90],
			[103, 2, 180],
		]) {
			pointer(target, 'pointermove', { clientX, clientY })
			expect(angle.value).toBe(expected)
		}
		pointer(target, 'lostpointercapture')
		pointer(target, 'pointermove', { clientX: 153, clientY: 52 })
		expect(angle.value).toBe(180)
	})

	test('uses a zero offset by default and wraps negative pointer angles', () => {
		const { target, el, zero } = fixture()
		const angle = shallowRef(0)
		new TestRotateHandler(el, zero, {
			value: 'rotate',
			aRef: angle,
			grabRef: shallowRef(),
			focusRef: shallowRef(),
		})
		pointer(target, 'pointerdown', { clientX: 115, clientY: 63 })
		pointer(target, 'pointermove', { clientX: 100, clientY: 0 })
		expect(angle.value).toBe(270)
	})

	test.each(['0..360', '-180..180', '-90..90'] as const)(
		'ignores the origin with range %s and a nonzero offset',
		(angleRange) => {
			const { target, el, zero } = fixture()
			const angle = shallowRef(42)
			new TestRotateHandler(el, zero, {
				value: 'rotate',
				aRef: angle,
				aOffset: 45,
				angleRange,
				grabRef: shallowRef(),
			})
			pointer(target, 'pointerdown', { clientX: 115, clientY: 63 })
			pointer(target, 'pointermove', { clientX: 100, clientY: 50 })
			expect(angle.value).toBe(42)
		},
	)

	test('wraps signed rotation in both directions for pointer and keyboard', () => {
		const { target, el, zero } = fixture()
		const angle = shallowRef(179)
		new TestRotateHandler(el, zero, {
			value: 'rotate',
			aRef: angle,
			angleRange: '-180..180',
			grabRef: shallowRef(),
			keyboard: { label: 'Rotate', step: 5 },
		})
		key(target, 'ArrowRight')
		expect(angle.value).toBe(-176)
		key(target, 'ArrowLeft')
		expect(angle.value).toBe(179)
		pointer(target, 'pointerdown', { clientX: 115, clientY: 63 })
		pointer(target, 'pointermove', { clientX: 75, clientY: 25 })
		expect(angle.value).toBe(-135)
	})

	test('folds reduced-range pointer positions and clamps keyboard steps', () => {
		const { target, el, zero } = fixture()
		const angle = shallowRef(0)
		new TestRotateHandler(el, zero, {
			value: 'rotate',
			aRef: angle,
			angleRange: '-90..90',
			grabRef: shallowRef(),
			keyboard: { label: 'Rotate', step: 100 },
		})
		pointer(target, 'pointerdown', { clientX: 115, clientY: 63 })
		pointer(target, 'pointermove', { clientX: 75, clientY: 75 })
		expect(angle.value).toBe(45)
		pointer(target, 'pointermove', { clientX: 75, clientY: 25 })
		expect(angle.value).toBe(-45)
		key(target, 'ArrowLeft')
		expect(angle.value).toBe(-90)
		key(target, 'ArrowRight')
		key(target, 'ArrowRight')
		expect(angle.value).toBe(90)
	})

	test('uses overridden angle calculation and normalization methods', () => {
		class CustomRotateHandler extends TestRotateHandler {
			protected override limitedAngleFromPosition(): number {
				return 12
			}

			protected override clampPitchAngle(value: number): number {
				return Math.min(20, super.clampPitchAngle(value))
			}
		}
		const { target, el, zero } = fixture()
		const angle = shallowRef(0)
		new CustomRotateHandler(el, zero, {
			value: 'rotate',
			aRef: angle,
			angleRange: '-90..90',
			grabRef: shallowRef(),
			keyboard: { label: 'Rotate', step: 10 },
		})
		pointer(target, 'pointerdown', { clientX: 115, clientY: 63 })
		pointer(target, 'pointermove', { clientX: 125, clientY: 75 })
		expect(angle.value).toBe(12)
		key(target, 'ArrowRight')
		expect(angle.value).toBe(20)
	})

	test('accounts for independent horizontal and vertical scaling when rotating', () => {
		const { target, el, zero } = fixture(100, 100)
		const angle = shallowRef(0)
		new TestRotateHandler(el, zero, {
			value: 'rotate',
			aRef: angle,
			grabRef: shallowRef(),
			focusRef: shallowRef(),
		})
		pointer(target, 'pointerdown', { clientX: 112.5, clientY: 63 })
		pointer(target, 'pointermove', { clientX: 125, clientY: 75 })
		expect(angle.value).toBeCloseTo((Math.atan2(50, 100) * 180) / Math.PI)
	})

	test('rotates with keyboard steps and wraps in both directions', () => {
		const { target, el, zero } = fixture()
		const angle = shallowRef(0)
		new TestRotateHandler(el, zero, {
			value: 'rotate',
			aRef: angle,
			grabRef: shallowRef(),
			focusRef: shallowRef(),
			keyboard: { label: 'Rotate', step: 5, smallStep: 1, bigStep: 10 },
		})
		key(target, 'ArrowDown')
		expect(angle.value).toBe(355)
		key(target, 'ArrowUp')
		expect(angle.value).toBe(0)
		key(target, 'ArrowLeft', { altKey: true })
		expect(angle.value).toBe(359)
		key(target, 'ArrowRight', { shiftKey: true })
		expect(angle.value).toBe(9)
		expect(key(target, 'End').defaultPrevented).toBe(false)
		expect(angle.value).toBe(9)
	})

	test('leaves rotation unchanged when the configured keyboard step is zero', () => {
		const { target, el, zero } = fixture()
		const angle = shallowRef(45)
		new TestRotateHandler(el, zero, {
			value: 'rotate',
			aRef: angle,
			grabRef: shallowRef(),
			focusRef: shallowRef(),
			keyboard: { label: 'Rotate', step: 0 },
		})
		expect(key(target, 'ArrowUp').defaultPrevented).toBe(true)
		expect(angle.value).toBe(45)
	})
})
