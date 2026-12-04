// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import MathDemo from '../../app/components/content/Logic/MathDemo.vue'
import Graphic2dInteractive from '../../app/components/utils/Graphic2dInteractive.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

afterEach(() => vi.restoreAllMocks())

it('displays the result of the selected operator', async () => {
	const demo = mountLogicComponent(MathDemo, {}, { Graphic2dInteractive: true })
	await setSignal(demo, 'A', 7)
	await setSignal(demo, 'B', 3)
	expect(readSignal(demo, 'R')).toBe('10')
	expect(demo.get('option[value="2"]').text()).toBe('Subtraction (−)')
	await demo.get('select').setValue('2')
	expect(readSignal(demo, 'R')).toBe('4')
	demo.unmount()
})

it('recomputes the curve when B changes', async () => {
	vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
		DOMRect.fromRect({ width: 400, height: 320 }),
	)
	const demo = mountLogicComponent(MathDemo, {}, { Graphic2dInteractive: true })
	expect(demo.get('select').text()).toContain('*')
	await demo.get('select').setValue('18')
	await setSignal(demo, 'B', 10)
	const graph = demo.getComponent(Graphic2dInteractive)
	expect(graph.props('graphic').point(15).value.y).toBe(5)
	await setSignal(demo, 'B', 20)
	expect(graph.props('graphic').point(15).value.y).toBe(15)
	demo.unmount()
})

it('uses the selected graph point as A', async () => {
	const demo = mountLogicComponent(MathDemo, {}, { Graphic2dInteractive: true })
	await demo.get('select').setValue('18')
	await setSignal(demo, 'B', 10)
	const graph = demo.getComponent(Graphic2dInteractive)
	graph.vm.$emit('select', graph.props('graphic').point(7))
	await nextTick()
	expect((demo.get('input').element as HTMLInputElement).value).toBe('7')
	demo.unmount()
})
