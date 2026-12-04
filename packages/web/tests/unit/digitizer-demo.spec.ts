// @vitest-environment happy-dom
import { expect, it } from 'vitest'

import DigitizerDemo from '../../app/components/content/Logic/DigitizerDemo.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

it.each([
	[-1, false, '0'],
	[0, false, '0'],
	[1, false, '1'],
	[-1, true, '1'],
	[0, true, '1'],
	[1, true, '0'],
] as const)('digitizes %i with invert=%s as %s', async (input, invert, output) => {
	const demo = mountLogicComponent(DigitizerDemo)
	await setSignal(demo, 'Input', input)
	await demo.get('input[type="checkbox"]').setValue(invert)
	expect(readSignal(demo, 'Output')).toBe(output)
	demo.unmount()
})
