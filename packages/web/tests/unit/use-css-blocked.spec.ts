// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import { useCssBlocked } from '../../app/composables/useCssBlocked'

const observers: FakeResizeObserver[] = []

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

function marker(visible: boolean) {
	const element = document.createElement('span')
	const rects = visible ? [new DOMRect()] : []
	vi.spyOn(element, 'getClientRects').mockReturnValue(
		Object.assign(rects, { item: (index: number) => rects[index] ?? null }),
	)
	return element
}

beforeEach(() => {
	observers.length = 0
	vi.stubGlobal('ResizeObserver', FakeResizeObserver)
})

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

describe('useCssBlocked', () => {
	it('observes a marker supplied before mount and cleans up on unmount', () => {
		const target = marker(false)
		let state: ReturnType<typeof useCssBlocked> | undefined
		const component = defineComponent({
			setup() {
				state = useCssBlocked()
				state.observe(target)
				expect(state.blocked.value).toBe(true)
				expect(state.ready.value).toBe(false)
				expect(observers).toHaveLength(0)
				return () => h('div')
			},
		})
		const wrapper = mount(component)
		if (!state) throw new Error('Missing composable state')
		const observer = observers[0]
		expect(observer?.observe).toHaveBeenCalledWith(target)
		expect(state.blocked.value).toBe(false)
		expect(state.ready.value).toBe(true)
		wrapper.unmount()
		expect(observer?.disconnect).toHaveBeenCalledOnce()
	})

	it('updates, replaces and clears the observed marker', () => {
		let state: ReturnType<typeof useCssBlocked> | undefined
		const wrapper = mount(
			defineComponent({
				setup() {
					state = useCssBlocked()
					return () => h('div')
				},
			}),
		)
		if (!state) throw new Error('Missing composable state')

		const first = marker(true)
		const second = marker(false)
		state.observe(first)
		const firstObserver = observers[0]
		expect(state.blocked.value).toBe(true)
		expect(state.ready.value).toBe(true)

		state.observe(second)
		const secondObserver = observers[1]
		expect(firstObserver?.disconnect).toHaveBeenCalledOnce()
		expect(secondObserver?.observe).toHaveBeenCalledWith(second)
		expect(state.blocked.value).toBe(false)

		const rects = [new DOMRect()]
		vi.mocked(second.getClientRects).mockReturnValue(
			Object.assign(rects, { item: (index: number) => rects[index] ?? null }),
		)
		secondObserver?.notify()
		expect(state.blocked.value).toBe(true)

		const noRects: DOMRect[] = []
		vi.mocked(second.getClientRects).mockReturnValue(
			Object.assign(noRects, { item: (index: number) => noRects[index] ?? null }),
		)
		secondObserver?.notify()
		expect(state.blocked.value).toBe(false)
		state.observe(null)
		expect(secondObserver?.disconnect).toHaveBeenCalledOnce()
		expect(state.blocked.value).toBe(true)
		expect(state.ready.value).toBe(false)
		secondObserver?.notify()
		expect(state.blocked.value).toBe(true)
		wrapper.unmount()
	})
})
