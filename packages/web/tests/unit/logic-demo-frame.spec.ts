// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import LogicDemoFrame, {
	LogicDemoFrameSpace,
	LogicDemoFrameXl,
} from '../../app/components/common/LogicDemoFrame'
import { useCssBlocked } from '../../app/composables/useCssBlocked'

const observers: FakeResizeObserver[] = []
let visible = false

class FakeResizeObserver implements ResizeObserver {
	observe = vi.fn()
	unobserve = vi.fn()
	disconnect = vi.fn()

	constructor(private callback: ResizeObserverCallback) {
		observers.push(this)
	}

	notify() {
		this.callback([], this)
	}
}

beforeEach(() => {
	observers.length = 0
	visible = false
	vi.stubGlobal('ResizeObserver', FakeResizeObserver)
	vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(() => {
		const rects = visible ? [new DOMRect()] : []
		return Object.assign(rects, { item: (index: number) => rects[index] ?? null })
	})
})

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

function mountFrame(component: typeof LogicDemoFrameXl, attachTo?: HTMLElement) {
	const parent = mount(
		defineComponent({
			setup() {
				const cssBlocked = useCssBlocked()
				return () =>
					h('section', [
						h(
							component,
							{ cssBlocked },
							{
								intro: () => h('p', 'Introduction'),
								default: () => h('button', 'Run'),
							},
						),
						h('output', cssBlocked.blocked.value ? 'blocked' : 'open'),
					])
			},
		}),
		{ attachTo },
	)
	return { parent, frame: parent.getComponent(component) }
}

describe('logic demo frame', () => {
	it('renders demo content in the alert description and forwards attributes', () => {
		const frame = mount(LogicDemoFrame, {
			attrs: { 'data-testid': 'example-demo' },
			slots: { default: '<p>Demo content</p>' },
		})

		expect(frame.attributes('data-testid')).toBe('example-demo')
		expect(frame.attributes('tabindex')).toBe('0')
		expect(frame.text()).toContain('Demo content')
		expect(frame.find('.logic-screen-mask').exists()).toBe(false)
		frame.unmount()
	})

	it('requires the parent to provide a blocking state for breakpoint frames', () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {})
		expect(() => mount(LogicDemoFrameXl)).toThrow('LogicDemoFrame requires cssBlocked')
	})

	it.each([
		[
			'xl',
			LogicDemoFrameXl,
			'This screen is too small to interact with this demo. Use a wider window.',
		],
		['space', LogicDemoFrameSpace, 'This demo needs more space. Use a wider window.'],
	])('follows the %s mask visibility', async (_, component, message) => {
		for (const maskVisible of [true, false]) {
			visible = maskVisible
			const { frame, parent } = mountFrame(component)
			await nextTick()

			const content = frame.get('.logic-screen-frame > div')
			expect(content.attributes('aria-hidden')).toBe(maskVisible ? 'true' : undefined)
			expect(content.text()).toBe('Run')
			const mask = frame.get('.logic-screen-mask')
			expect(mask.classes()).toContain('@max-xl/logic:flex')
			expect(mask.text()).toContain(message)
			const hint = mask.get('p > span')
			expect(hint.classes()).toEqual(expect.arrayContaining(['hidden', 'lg:block']))
			expect(hint.text()).toBe(
				'Collapsing the side menu may provide enough space to interact with this demo.',
			)
			const observer = observers.at(-1)
			expect(observer?.observe).toHaveBeenCalledWith(mask.get('span').element)
			expect(parent.get('output').text()).toBe(maskVisible ? 'blocked' : 'open')
			parent.unmount()
			expect(observer?.disconnect).toHaveBeenCalledOnce()
		}
	})

	it('updates interaction state and releases focus and pointer capture when the mask appears', async () => {
		const { frame, parent } = mountFrame(LogicDemoFrameXl, document.body)
		await nextTick()
		const content = frame.get('.logic-screen-frame > div')
		const observer = observers.at(-1)
		const button = frame.get('button').element
		const releasePointerCapture = vi.fn()
		button.hasPointerCapture = vi.fn().mockReturnValue(true)
		button.releasePointerCapture = releasePointerCapture
		await nextTick()
		expect(content.attributes('inert')).toBeUndefined()
		button.focus()
		button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 }))

		visible = true
		observer?.notify()
		await nextTick()
		expect(content.attributes('inert')).toBeDefined()
		expect(content.attributes('aria-hidden')).toBe('true')
		expect(parent.get('output').text()).toBe('blocked')
		expect(document.activeElement).not.toBe(button)
		expect(releasePointerCapture).toHaveBeenCalledWith(7)
		expect(frame.attributes('tabindex')).toBeUndefined()

		visible = false
		observer?.notify()
		await nextTick()
		expect(content.attributes('inert')).toBeUndefined()
		expect(content.attributes('aria-hidden')).toBeUndefined()
		expect(parent.get('output').text()).toBe('open')
		expect(frame.attributes('tabindex')).toBe('0')
		parent.unmount()
	})

	it('moves observation when the parent replaces its blocking state', async () => {
		const useFirst = ref(true)
		let first: ReturnType<typeof useCssBlocked> | undefined
		let second: ReturnType<typeof useCssBlocked> | undefined
		const parent = mount(
			defineComponent({
				setup() {
					const firstState = useCssBlocked()
					const secondState = useCssBlocked()
					first = firstState
					second = secondState
					return () =>
						h(LogicDemoFrameXl, {
							cssBlocked: useFirst.value ? firstState : secondState,
						})
				},
			}),
		)
		await nextTick()
		if (!first || !second) throw new Error('Missing blocking states')
		const firstObserver = observers.at(-1)
		expect(first.blocked.value).toBe(false)
		expect(second.blocked.value).toBe(true)

		useFirst.value = false
		await nextTick()
		expect(firstObserver?.disconnect).toHaveBeenCalledOnce()
		expect(first.blocked.value).toBe(true)
		expect(second.blocked.value).toBe(false)
		expect(observers.at(-1)?.observe).toHaveBeenCalledOnce()
		parent.unmount()
	})
})
