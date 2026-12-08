// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import PulseDemo from '../../app/components/content/Logic/PulseDemo.vue'
import { mountLogicComponent, setSignal } from '../support/logic-component'

vi.mock('@vueuse/core', async (importOriginal) => ({
	...(await importOriginal<typeof import('@vueuse/core')>()),
	useCurrentElement: () => ref(null),
	useElementVisibility: () => ref(true),
	useFocusWithin: () => ({ focused: ref(false) }),
}))

afterEach(() => vi.useRealTimers())

it.each([
	[0, 1, [1, 0, 1, 0, 1, 0]],
	[1, 0, [0, 1, 0, 1, 0, 1]],
	[1, 3, [0, 0, 1, 0, 0, 0]],
	[3, 0, [0, 0, 0, 1, 0, 0]],
	[2, 1, [0, 0, 0, 1, 0, 1]],
	[1, 2, [0, 0, 1, 0, 1, 0]],
	[1, 1, [0, 0, 0, 0, 0, 0]],
	[-1, 0, [0, 0, 1, 0, 1, 0]],
])('reports pulse outputs for %i → %i', async (previous, current, expected) => {
	vi.useFakeTimers()
	const demo = mountLogicComponent(PulseDemo)
	await setSignal(demo, 'Input', previous)
	await vi.advanceTimersByTimeAsync(500)
	await setSignal(demo, 'Input', current)
	await vi.advanceTimersByTimeAsync(500)
	const outputs = demo
		.findAll('tbody td')
		.slice(1)
		.map((cell) => Number(cell.text()))
	expect(outputs).toEqual(expected)
	demo.unmount()
})

it.each([
	['rise', 0, 1],
	['fall', 1, 0],
	['anyrise', 1, 3],
	['anyfall', 3, 0],
	['increment', 1, 2],
	['decrement', 2, 1],
] as const)('records %s in its corresponding graph', async (name, previous, current) => {
	vi.useFakeTimers()
	const demo = mountLogicComponent(PulseDemo)
	await setSignal(demo, 'Input', previous)
	await vi.advanceTimersByTimeAsync(500)
	await setSignal(demo, 'Input', current)
	await vi.advanceTimersByTimeAsync(500)
	expect(demo.get(`[data-testid="pulse-history-${name}"] path`).attributes('d')).toMatch(
		/V4 H600$/,
	)
	demo.unmount()
})
