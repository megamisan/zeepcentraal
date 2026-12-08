// @vitest-environment happy-dom
import { expect, it } from 'vitest'

import DemultiplexerDemo from '../../app/components/content/Logic/DemultiplexerDemo.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

it('routes the input to the selected output and clears all others', async () => {
	const demo = mountLogicComponent(DemultiplexerDemo)
	await setSignal(demo, 'Input', -42)
	for (const selector of [1, 2, 3, 4, 0, 5, -1]) {
		await setSignal(demo, 'Selector', selector)
		for (let output = 1; output <= 4; output++) {
			expect(readSignal(demo, `Output ${output}`)).toBe(output === selector ? '-42' : '0')
		}
	}
	demo.unmount()
})
