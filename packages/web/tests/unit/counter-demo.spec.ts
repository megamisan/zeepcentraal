// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'

import CounterDemo from '../../app/components/content/Logic/CounterDemo.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

describe('counter demo', () => {
	it.each([
		['Increment', 10],
		['Decrement', -10],
	] as const)('wraps at the %s limit', async (input, limit) => {
		const demo = mountLogicComponent(CounterDemo)
		for (let count = 0; count < 10; count++) {
			await setSignal(demo, input, 1)
			await setSignal(demo, input, 0)
		}
		expect(readSignal(demo, 'Counter')).toBe(String(limit))
		await setSignal(demo, input, 1)
		expect(readSignal(demo, 'Counter')).toBe('0')
		demo.unmount()
	})

	it('only counts a zero-to-one transition', async () => {
		const demo = mountLogicComponent(CounterDemo)
		await setSignal(demo, 'Increment', 2)
		await setSignal(demo, 'Increment', 1)
		expect(readSignal(demo, 'Counter')).toBe('0')
		await setSignal(demo, 'Increment', 0)
		await setSignal(demo, 'Increment', 1)
		expect(readSignal(demo, 'Counter')).toBe('1')
		demo.unmount()
	})

	it('resets the counter on a zero-to-one transition', async () => {
		const demo = mountLogicComponent(CounterDemo)
		await setSignal(demo, 'Increment', 1)
		await setSignal(demo, 'Reset', 1)
		expect(readSignal(demo, 'Counter')).toBe('0')
		demo.unmount()
	})
})
