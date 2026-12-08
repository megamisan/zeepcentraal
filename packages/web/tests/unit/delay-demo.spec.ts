// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'

import DelayDemo from '../../app/components/content/Logic/DelayDemo.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

afterEach(() => vi.useRealTimers())

it('replays sampled values in order after ten ticks', async () => {
	vi.useFakeTimers()
	const demo = mountLogicComponent(DelayDemo)
	for (const value of [11, 22, 33]) {
		await setSignal(demo, 'Input', value)
		await vi.advanceTimersByTimeAsync(500)
		expect(readSignal(demo, 'Output')).toBe('0')
	}
	await setSignal(demo, 'Input', 0)
	await vi.advanceTimersByTimeAsync(3500)
	expect(readSignal(demo, 'Output')).toBe('0')
	for (const value of [11, 22, 33]) {
		await vi.advanceTimersByTimeAsync(500)
		expect(readSignal(demo, 'Output')).toBe(String(value))
	}
	demo.unmount()
	expect(vi.getTimerCount()).toBe(0)
})
