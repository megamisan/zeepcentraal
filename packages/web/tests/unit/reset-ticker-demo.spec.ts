// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'

import ResetTickerDemo from '../../app/components/content/Logic/ResetTickerDemo.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

afterEach(() => vi.useRealTimers())

it('resets on a sampled rising edge and keeps counting while held', async () => {
	vi.useFakeTimers()
	const demo = mountLogicComponent(ResetTickerDemo)
	expect(readSignal(demo, 'Current tick')).toBe('0')
	await vi.advanceTimersByTimeAsync(1000)
	expect(readSignal(demo, 'Current tick')).toBe('2')
	await setSignal(demo, 'Reset', 1)
	await vi.advanceTimersByTimeAsync(500)
	expect(readSignal(demo, 'Current tick')).toBe('0')
	await vi.advanceTimersByTimeAsync(500)
	expect(readSignal(demo, 'Current tick')).toBe('1')
	await setSignal(demo, 'Reset', 0)
	await vi.advanceTimersByTimeAsync(500)
	await setSignal(demo, 'Reset', 1)
	await vi.advanceTimersByTimeAsync(500)
	expect(readSignal(demo, 'Current tick')).toBe('0')
	demo.unmount()
	expect(vi.getTimerCount()).toBe(0)
})
