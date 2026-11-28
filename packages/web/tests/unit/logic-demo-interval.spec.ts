import { afterEach, describe, expect, it, vi } from 'vitest'
import { type App, createRenderer, nextTick, ref } from 'vue'

import { useLogicDemoInterval } from '../../app/composables/useLogicDemoInterval'

const renderer = createRenderer<object, object>({
	patchProp() {},
	insert() {},
	remove() {},
	createElement: () => ({}),
	createText: () => ({}),
	createComment: () => ({}),
	setText() {},
	setElementText() {},
	parentNode: () => null,
	nextSibling: () => null,
})

const apps: App<object>[] = []

function setup(
	tick: () => void,
	options: Parameters<typeof useLogicDemoInterval>[1] = {},
): { controller: ReturnType<typeof useLogicDemoInterval>; app: App<object> } {
	let controller: ReturnType<typeof useLogicDemoInterval> | undefined
	const app = renderer.createApp({
		setup() {
			controller = useLogicDemoInterval(tick, options)
			return () => null
		},
	})
	app.mount({})
	if (!controller) throw new Error('Interval did not start')
	apps.push(app)
	return { controller, app }
}

afterEach(() => {
	for (const app of apps.splice(0)) app.unmount()
	vi.useRealTimers()
})

describe('logic demo interval', () => {
	it('ticks at the default interval', () => {
		vi.useFakeTimers()
		const tick = vi.fn()
		setup(tick)

		vi.advanceTimersByTime(499)
		expect(tick).not.toHaveBeenCalled()
		vi.advanceTimersByTime(1)
		expect(tick).toHaveBeenCalledTimes(1)
	})

	it('pauses and resumes when active changes', async () => {
		vi.useFakeTimers()
		const tick = vi.fn()
		const active = ref(true)
		const { controller } = setup(tick, { interval: 500, active })
		active.value = false
		await nextTick()
		vi.advanceTimersByTime(500)
		expect(tick).not.toHaveBeenCalled()

		active.value = true
		await nextTick()
		vi.advanceTimersByTime(500)
		expect(tick).toHaveBeenCalledTimes(1)
		expect(controller.isActive.value).toBe(true)
	})

	it('restarts the timer when the interval changes', () => {
		vi.useFakeTimers()
		const tick = vi.fn()
		const interval = ref(100)
		setup(tick, { interval })

		vi.advanceTimersByTime(50)
		interval.value = 250
		vi.advanceTimersByTime(249)
		expect(tick).not.toHaveBeenCalled()
		vi.advanceTimersByTime(1)
		expect(tick).toHaveBeenCalledTimes(1)
	})

	it('keeps an initially inactive interval paused when its delay changes', async () => {
		vi.useFakeTimers()
		const tick = vi.fn()
		const active = ref(false)
		const interval = ref(100)
		const { controller } = setup(tick, { active, interval })

		interval.value = 250
		await nextTick()
		expect(controller.isActive.value).toBe(false)
		expect(vi.getTimerCount()).toBe(0)
		vi.advanceTimersByTime(500)
		expect(tick).not.toHaveBeenCalled()
	})

	it('uses the latest interval after resuming', async () => {
		vi.useFakeTimers()
		const tick = vi.fn()
		const active = ref(false)
		const interval = ref(100)
		setup(tick, { active: () => active.value, interval: () => interval.value })
		interval.value = 250
		active.value = true
		await nextTick()
		vi.advanceTimersByTime(249)
		expect(tick).not.toHaveBeenCalled()
		vi.advanceTimersByTime(1)
		expect(tick).toHaveBeenCalledTimes(1)
	})

	it('uses a changed interval after pausing a running timer', async () => {
		vi.useFakeTimers()
		const tick = vi.fn()
		const active = ref(true)
		const interval = ref(100)
		setup(tick, { active, interval })
		active.value = false
		await nextTick()
		interval.value = 75
		vi.advanceTimersByTime(500)
		expect(tick).not.toHaveBeenCalled()
		active.value = true
		await nextTick()
		vi.advanceTimersByTime(74)
		expect(tick).not.toHaveBeenCalled()
		vi.advanceTimersByTime(1)
		expect(tick).toHaveBeenCalledTimes(1)
	})

	it('cancels the interval when its component unmounts', () => {
		vi.useFakeTimers()
		const tick = vi.fn()
		const { app } = setup(tick, { interval: 500 })

		app.unmount()
		apps.splice(apps.indexOf(app), 1)
		vi.advanceTimersByTime(1000)
		expect(tick).not.toHaveBeenCalled()
		expect(vi.getTimerCount()).toBe(0)
	})
})
