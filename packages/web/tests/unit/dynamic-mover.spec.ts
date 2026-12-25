import { describe, expect, it } from 'vitest'

import { initialMoverState, moverPosition, moverTick } from '../../app/utils/dynamicMover'

describe('dynamic mover', () => {
	it('moves at the selected rate and pulses once on reaching the target', () => {
		const inputs = { move: 1, reverse: 0, invert: 0 }
		let state = initialMoverState()
		for (let i = 0; i < 4; i++) state = moverTick(state, inputs, 1)
		expect(state.progress).toBe(1)
		expect(state.target).toBe(1)
		expect(moverTick(state, inputs, 1).target).toBe(0)
	})

	it('reverses on a new invert edge and stops at the start', () => {
		const inputs = { move: 1, reverse: 0, invert: 0 }
		const moving = moverTick(initialMoverState(), inputs, 0.5)
		const stopped = moverTick(moving, { ...inputs, invert: 1 }, 1)
		expect(stopped.progress).toBe(0)
		expect(stopped.start).toBe(1)
		expect(moverPosition(stopped.progress)).toBe(0)
	})

	it('clamps overshoot at both ends and reverses immediately on a new edge', () => {
		const inputs = { move: 0, reverse: 0, invert: 0 }
		const movingToTarget = { ...initialMoverState(), progress: 0.9, direction: 1 as const }
		const atTarget = moverTick(movingToTarget, inputs, 1)
		expect(atTarget).toMatchObject({ progress: 1, direction: 0, target: 1, start: 0 })
		const reversing = moverTick(atTarget, { ...inputs, reverse: 1 }, 1)
		expect(reversing).toMatchObject({ progress: 0.75, direction: -1, target: 0, start: 0 })

		const movingToStart = { ...initialMoverState(), progress: 0.1, direction: -1 as const }
		const atStart = moverTick(movingToStart, inputs, 1)
		expect(atStart).toMatchObject({ progress: 0, direction: 0, target: 0, start: 1 })
		const restarting = moverTick(atStart, { ...inputs, move: 1 }, 1)
		expect(restarting).toMatchObject({ progress: 0.25, direction: 1, target: 0, start: 0 })
	})

	it('ignores a held start signal and waits for a new edge', () => {
		const inputs = { move: 1, reverse: 0, invert: 0 }
		const atTarget = { ...initialMoverState(), progress: 1, previous: inputs }
		expect(moverTick(atTarget, inputs, 1).direction).toBe(0)
	})
})
