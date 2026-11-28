// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'

import TriggerDemo from '../../app/components/content/Logic/TriggerDemo.vue'
import { mountLogicComponent } from '../support/logic-component'

afterEach(() => {
	vi.restoreAllMocks()
	vi.useRealTimers()
})

it('counts an object only while it crosses the trigger and removes it afterwards', async () => {
	vi.useFakeTimers()
	vi.spyOn(Math, 'random').mockReturnValue(0.999)
	const demo = mountLogicComponent(TriggerDemo)
	const count = demo.get('svg').element.nextElementSibling
	if (!count) throw new Error('Missing object count')
	await demo.get('svg').trigger('click', { offsetY: 30 })
	expect(demo.findAll('circle')).toHaveLength(1)
	expect(count.textContent).toContain('0')
	await vi.advanceTimersByTimeAsync(1200)
	expect(count.textContent).toContain('1')
	await vi.advanceTimersByTimeAsync(2500)
	expect(count.textContent).toContain('0')
	expect(demo.findAll('circle')).toHaveLength(0)
	demo.unmount()
})

it('counts overlapping objects independently as they enter and leave', async () => {
	vi.useFakeTimers()
	vi.spyOn(Math, 'random').mockReturnValue(0.999)
	const demo = mountLogicComponent(TriggerDemo)
	const svg = demo.get('svg')
	const count = svg.element.nextElementSibling?.lastElementChild
	if (!count) throw new Error('Missing object count')
	await svg.trigger('click', { offsetY: 20 })
	await vi.advanceTimersByTimeAsync(500)
	await svg.trigger('click', { offsetY: 40 })
	await vi.advanceTimersByTimeAsync(700)
	expect(count.textContent).toBe('1')
	await vi.advanceTimersByTimeAsync(400)
	expect(count.textContent).toBe('2')
	await vi.advanceTimersByTimeAsync(900)
	expect(count.textContent).toBe('1')
	await vi.advanceTimersByTimeAsync(1500)
	expect(count.textContent).toBe('0')
	expect(demo.findAll('circle')).toHaveLength(0)
	demo.unmount()
})

it('limits objects to twenty and accepts another once they leave', async () => {
	vi.useFakeTimers()
	const random = vi.spyOn(Math, 'random').mockReturnValue(0.999)
	const demo = mountLogicComponent(TriggerDemo)
	const svg = demo.get('svg')
	const count = svg.element.nextElementSibling?.lastElementChild
	if (!count) throw new Error('Missing object count')
	for (let index = 0; index < 21; index++) {
		await svg.trigger('click', { offsetY: 30 })
	}
	expect(demo.findAll('circle')).toHaveLength(20)
	expect(random).toHaveBeenCalledTimes(20)
	await vi.advanceTimersByTimeAsync(1200)
	expect(count.textContent).toBe('20')
	await vi.advanceTimersByTimeAsync(2500)
	expect(count.textContent).toBe('0')
	expect(demo.findAll('circle')).toHaveLength(0)
	await svg.trigger('click', { offsetY: 30 })
	expect(demo.findAll('circle')).toHaveLength(1)
	expect(random).toHaveBeenCalledTimes(21)
	demo.unmount()
})
