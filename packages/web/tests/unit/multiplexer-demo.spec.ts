// @vitest-environment happy-dom
import { expect, it } from 'vitest'

import MultiplexerDemo from '../../app/components/content/Logic/MultiplexerDemo.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

it('selects one input and returns zero for an invalid selector', async () => {
	const demo = mountLogicComponent(MultiplexerDemo)
	for (const [index, value] of [11, -22, 33, 44].entries()) {
		await setSignal(demo, `Input ${index + 1}`, value)
	}
	for (const [selector, expected] of [
		[1, 11],
		[2, -22],
		[3, 33],
		[4, 44],
		[0, 0],
		[5, 0],
		[-1, 0],
	] as const) {
		await setSignal(demo, 'Selector', selector)
		expect(readSignal(demo, 'Output')).toBe(String(expected))
	}
	demo.unmount()
})
