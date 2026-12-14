// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'

import TimerDemo from '../../app/components/content/Logic/TimerDemo.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

afterEach(() => vi.useRealTimers())

it('starts, restarts on a new edge, and pulses for one tick on completion', async () => {
	vi.useFakeTimers()
	const demo = mountLogicComponent(TimerDemo)
	expect(readSignal(demo, 'Internal')).toBe('0')
	expect(readSignal(demo, 'End')).toBe('0')
	await setSignal(demo, 'Initial', 3)
	await setSignal(demo, 'Start', 1)
	await vi.advanceTimersByTimeAsync(500)
	expect(readSignal(demo, 'Internal')).toBe('3')
	await setSignal(demo, 'Start', 0)
	await vi.advanceTimersByTimeAsync(500)
	expect(readSignal(demo, 'Internal')).toBe('2')
	await setSignal(demo, 'Start', 1)
	await vi.advanceTimersByTimeAsync(500)
	expect(readSignal(demo, 'Internal')).toBe('3')
	await vi.advanceTimersByTimeAsync(1500)
	expect(readSignal(demo, 'Internal')).toBe('0')
	expect(readSignal(demo, 'End')).toBe('1')
	await vi.advanceTimersByTimeAsync(500)
	expect(readSignal(demo, 'End')).toBe('0')
	demo.unmount()
	expect(vi.getTimerCount()).toBe(0)
})
