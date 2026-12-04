// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import Math3Demo from '../../app/components/content/Logic/Math3Demo.vue'
import Graphic2dInteractive from '../../app/components/utils/Graphic2dInteractive.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

afterEach(() => vi.restoreAllMocks())

it('updates the interpolation curve when its endpoints change', async () => {
	vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
		DOMRect.fromRect({ width: 400, height: 320 }),
	)
	const demo = mountLogicComponent(Math3Demo, {}, { Graphic2dInteractive: true })
	expect(demo.get('select').text()).not.toContain('*')
	await setSignal(demo, 'B', 10_000)
	await setSignal(demo, 'C ÷10k', 2_500)
	const graph = demo.getComponent(Graphic2dInteractive)
	expect(graph.props('currentPoint')?.value).toEqual({ x: 2500, y: 2500 })
	await setSignal(demo, 'A', -10_000)
	expect(graph.props('currentPoint')?.value).toEqual({ x: 2500, y: -5000 })
	await setSignal(demo, 'B', 20_000)
	expect(graph.props('currentPoint')?.value).toEqual({ x: 2500, y: -2500 })
	demo.unmount()
})

it('displays the interpolated result', async () => {
	const demo = mountLogicComponent(Math3Demo, {}, { Graphic2dInteractive: true })
	await setSignal(demo, 'B', 10_000)
	await setSignal(demo, 'C ÷10k', 2_500)
	expect(readSignal(demo, 'R')).toBe('2500')
	demo.unmount()
})

it('displays the result of the selected interpolation', async () => {
	const demo = mountLogicComponent(Math3Demo, {}, { Graphic2dInteractive: true })
	await setSignal(demo, 'B', 10_000)
	await setSignal(demo, 'C ÷10k', 2500)
	expect(demo.get('option[value="2"]').text()).toBe(
		'Smooth linear interpolation (Smooth LERP) (smoothlerp)',
	)
	await demo.get('select').setValue('2')
	expect(readSignal(demo, 'R')).toBe('1562')
	demo.unmount()
})

it('uses the selected graph point as C', async () => {
	const demo = mountLogicComponent(Math3Demo, {}, { Graphic2dInteractive: true })
	await setSignal(demo, 'A', -10_000)
	await setSignal(demo, 'B', 20_000)
	const graph = demo.getComponent(Graphic2dInteractive)
	graph.vm.$emit('select', graph.props('graphic').point(7500))
	await nextTick()
	expect(graph.props('currentPoint')?.value).toEqual({ x: 7500, y: 12500 })
	expect(readSignal(demo, 'R')).toBe('12500')
	demo.unmount()
})
