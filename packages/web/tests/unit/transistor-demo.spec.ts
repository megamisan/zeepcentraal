// @vitest-environment happy-dom
import { expect, it } from 'vitest'

import TransistorDemo from '../../app/components/content/Logic/TransistorDemo.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

it('transmits the source only while the gate is nonzero', async () => {
	const demo = mountLogicComponent(TransistorDemo)
	await setSignal(demo, 'Source', -42)
	expect(readSignal(demo, 'Drain')).toBe('0')
	await setSignal(demo, 'Gate', 1)
	expect(readSignal(demo, 'Drain')).toBe('-42')
	await setSignal(demo, 'Gate', -2)
	expect(readSignal(demo, 'Drain')).toBe('-42')
	await setSignal(demo, 'Gate', 0)
	expect(readSignal(demo, 'Drain')).toBe('0')
	demo.unmount()
})
