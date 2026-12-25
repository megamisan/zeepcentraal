import { afterEach, describe, expect, it, vi } from 'vitest'
import { type App, createRenderer } from 'vue'

import { useLogicDemoClock } from '../../app/composables/useLogicDemoClock'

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

function setup(tick: () => boolean): { wake: () => void; app: App<object> } {
	let wake: (() => void) | undefined
	const app = renderer.createApp({
		setup() {
			wake = useLogicDemoClock(tick)
			return () => null
		},
	})
	app.mount({})
	if (!wake) throw new Error('Clock did not start')
	apps.push(app)
	return { wake, app }
}

afterEach(() => {
	for (const app of apps.splice(0)) app.unmount()
	vi.useRealTimers()
})

describe('logic demo clock', () => {
	it('coalesces wakes and waits 250ms before ticking', () => {
		vi.useFakeTimers()
		const tick = vi.fn<() => boolean>().mockReturnValue(false)
		const { wake } = setup(tick)
		expect(vi.getTimerCount()).toBe(0)
		wake()
		wake()
		expect(vi.getTimerCount()).toBe(1)
		vi.advanceTimersByTime(249)
		expect(tick).not.toHaveBeenCalled()
		vi.advanceTimersByTime(1)
		expect(tick).toHaveBeenCalledTimes(1)
		expect(vi.getTimerCount()).toBe(0)
	})

	it('continues while the callback returns true and stops when it returns false', () => {
		vi.useFakeTimers()
		const tick = vi.fn<() => boolean>().mockReturnValueOnce(true).mockReturnValue(false)
		const { wake } = setup(tick)
		wake()
		vi.advanceTimersByTime(250)
		expect(tick).toHaveBeenCalledTimes(1)
		vi.advanceTimersByTime(250)
		expect(tick).toHaveBeenCalledTimes(2)
		vi.advanceTimersByTime(1000)
		expect(tick).toHaveBeenCalledTimes(2)
	})

	it('can restart after the callback stops the clock', () => {
		vi.useFakeTimers()
		const tick = vi.fn<() => boolean>().mockReturnValue(false)
		const { wake } = setup(tick)
		wake()
		vi.advanceTimersByTime(250)
		wake()
		vi.advanceTimersByTime(250)
		expect(tick).toHaveBeenCalledTimes(2)
	})

	it('cancels the pending tick when its component unmounts', () => {
		vi.useFakeTimers()
		const tick = vi.fn<() => boolean>().mockReturnValue(true)
		const { wake, app } = setup(tick)
		wake()
		vi.advanceTimersByTime(250)
		expect(tick).toHaveBeenCalledTimes(1)
		app.unmount()
		apps.splice(apps.indexOf(app), 1)
		expect(vi.getTimerCount()).toBe(0)
		vi.advanceTimersByTime(1000)
		expect(tick).toHaveBeenCalledTimes(1)
	})
})
