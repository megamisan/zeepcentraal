// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import DateTimeDemo from '../../app/components/content/Logic/DateTimeDemo.vue'
import { mountLogicComponent } from '../support/logic-component'

const originalTimezone = process.env.TZ
afterEach(() => {
	if (originalTimezone === undefined) delete process.env.TZ
	else process.env.TZ = originalTimezone
	vi.restoreAllMocks()
	vi.useRealTimers()
})

it('displays the current local date and switches to UTC', async () => {
	process.env.TZ = 'America/New_York'
	vi.useFakeTimers()
	vi.setSystemTime(new Date('2024-01-02T03:04:05.000Z'))
	const demo = mountLogicComponent(DateTimeDemo)
	await nextTick()
	const date = demo.get('.w-32')
	expect(date.text().replace(/\s+/g, ' ')).toBe('2024/01/01 22:04:05')
	await demo.get('input[type="checkbox"]').setValue(true)
	await vi.advanceTimersByTimeAsync(1000)
	expect(date.text().replace(/\s+/g, ' ')).toBe('2024/01/02 03:04:06')
	demo.unmount()
})

it('updates the displayed date every second', async () => {
	process.env.TZ = 'America/New_York'
	vi.useFakeTimers()
	vi.setSystemTime(new Date('2024-01-02T03:04:05.000Z'))
	const demo = mountLogicComponent(DateTimeDemo)
	const date = demo.get('.w-32')
	await vi.advanceTimersByTimeAsync(1000)
	expect(date.text().replace(/\s+/g, ' ')).toBe('2024/01/01 22:04:06')
	demo.unmount()
})

it('switches back to local time', async () => {
	process.env.TZ = 'America/New_York'
	vi.useFakeTimers()
	vi.setSystemTime(new Date('2024-01-02T03:04:05.000Z'))
	const demo = mountLogicComponent(DateTimeDemo)
	const date = demo.get('.w-32')
	await demo.get('input[type="checkbox"]').setValue(true)
	await vi.advanceTimersByTimeAsync(1000)
	await demo.get('input[type="checkbox"]').setValue(false)
	await vi.advanceTimersByTimeAsync(1000)
	expect(date.text().replace(/\s+/g, ' ')).toBe('2024/01/01 22:04:07')
	demo.unmount()
})

it('clears its update interval on unmount', () => {
	vi.useFakeTimers()
	const setIntervalSpy = vi.spyOn(window, 'setInterval')
	const clearIntervalSpy = vi.spyOn(window, 'clearInterval')
	const demo = mountLogicComponent(DateTimeDemo)
	demo.unmount()
	expect(clearIntervalSpy).toHaveBeenCalledWith(setIntervalSpy.mock.results[0]?.value)
})
