// @vitest-environment happy-dom
import { expect, it } from 'vitest'

import LatchDemo from '../../app/components/content/Logic/LatchDemo.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

it('toggles the latch only on a 0 to 1 transition', async () => {
	const demo = mountLogicComponent(LatchDemo)
	expect(readSignal(demo, 'Output')).toBe('0')
	await setSignal(demo, 'Input', 1)
	expect(readSignal(demo, 'Output')).toBe('1')
	await setSignal(demo, 'Input', 2)
	await setSignal(demo, 'Input', 1)
	expect(readSignal(demo, 'Output')).toBe('1')
	await setSignal(demo, 'Input', 0)
	await setSignal(demo, 'Input', 1)
	expect(readSignal(demo, 'Output')).toBe('0')
	demo.unmount()
})
