// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest'
import { nextTick } from 'vue'

import MemoryDemo from '../../app/components/content/Logic/MemoryDemo.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

afterEach(() => sessionStorage.clear())

it('writes while enabled and retains the last value when disabled', async () => {
	const demo = mountLogicComponent(MemoryDemo)
	expect(readSignal(demo, 'Output')).toBe('0')
	await setSignal(demo, 'Input', 42)
	expect(readSignal(demo, 'Output')).toBe('0')
	await setSignal(demo, 'Write', 1)
	expect(readSignal(demo, 'Output')).toBe('42')
	await setSignal(demo, 'Input', -7)
	expect(readSignal(demo, 'Output')).toBe('-7')
	await setSignal(demo, 'Write', 0)
	await setSignal(demo, 'Input', 5)
	expect(readSignal(demo, 'Output')).toBe('-7')
	expect(sessionStorage.getItem('cheese_memory')).toBeNull()
	demo.unmount()
})

it('loads and saves the cheese memory in session storage', async () => {
	sessionStorage.setItem('cheese_memory', '-13')
	const demo = mountLogicComponent(MemoryDemo, { cheese: true })
	await nextTick()
	expect(readSignal(demo, 'Output')).toBe('-13')
	await setSignal(demo, 'Input', 26)
	await setSignal(demo, 'Write', 1)
	expect(readSignal(demo, 'Output')).toBe('26')
	expect(sessionStorage.getItem('cheese_memory')).toBe('26')
	demo.unmount()
	const restored = mountLogicComponent(MemoryDemo, { cheese: true })
	await nextTick()
	expect(readSignal(restored, 'Output')).toBe('26')
	restored.unmount()
})
