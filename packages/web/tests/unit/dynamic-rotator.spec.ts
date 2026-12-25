import { describe, expect, it } from 'vitest'

import { rotatorAngleSignal, rotatorTarget, rotatorTick } from '../../app/utils/dynamicRotator'

describe('dynamic rotator', () => {
	const initial = { angle: 350, angleSignal: 3500000, stopped: false, crossed: 0 }

	it.each([0, 2, -1])('crosses the target without a pulse when mode is %i', (mode) => {
		const inputs = { speed: 800000, mode, target: 50000 }
		const crossed = rotatorTick(initial, inputs)
		expect(crossed).toEqual({ angle: 10, angleSignal: 3700000, stopped: false, crossed: 0 })
		expect(rotatorTick(crossed, inputs)).toEqual({
			angle: 30,
			angleSignal: 300000,
			stopped: false,
			crossed: 0,
		})
		expect(rotatorTick(initial, { speed: -800000, mode, target: 3400000 })).toEqual({
			angle: 330,
			angleSignal: 3300000,
			stopped: false,
			crossed: 0,
		})
	})

	it('pulses for one tick when reaching the target in mode 1', () => {
		const inputs = { speed: 800000, mode: 1, target: 50000 }
		const stopped = rotatorTick(initial, inputs)
		expect(stopped).toEqual({ angle: 5, angleSignal: 50000, stopped: true, crossed: 1 })
		expect(rotatorTick(stopped, inputs)).toEqual({
			angle: 5,
			angleSignal: 50000,
			stopped: true,
			crossed: 0,
		})
	})

	it('stops at a target in the negative direction until continuous mode resumes', () => {
		const inputs = { speed: -800000, mode: 1, target: 3400000 }
		const stopped = rotatorTick(initial, inputs)
		expect(stopped).toEqual({ angle: 340, angleSignal: 3400000, stopped: true, crossed: 1 })
		expect(rotatorTick(stopped, inputs)).toEqual({
			angle: 340,
			angleSignal: 3400000,
			stopped: true,
			crossed: 0,
		})
		expect(rotatorTick(stopped, { ...inputs, mode: 2 })).toEqual({
			angle: 340,
			angleSignal: 3400000,
			stopped: true,
			crossed: 0,
		})
		expect(rotatorTick(stopped, { ...inputs, speed: 0 })).toEqual({
			angle: 340,
			angleSignal: 3400000,
			stopped: true,
			crossed: 0,
		})
		expect(rotatorTick(stopped, { ...inputs, mode: 0 }).angle).toBe(320)
	})

	it('waits until crossing after landing exactly on the target in the negative direction', () => {
		const inputs = { speed: -800000, mode: 1, target: 3300000 }
		const onTarget = rotatorTick(initial, inputs)
		expect(onTarget).toEqual({ angle: 330, angleSignal: 3300000, stopped: false, crossed: 0 })
		expect(rotatorTick(onTarget, inputs)).toEqual({
			angle: 330,
			angleSignal: 3300000,
			stopped: true,
			crossed: 1,
		})
	})

	it('does not stop immediately at the target when rotating positively', () => {
		const state = { angle: 0, angleSignal: 0, stopped: false, crossed: 0 }
		const inputs = { speed: 3600000, mode: 1, target: 0 }
		let positive = rotatorTick(state, inputs)
		expect(positive).toEqual({
			angle: 90,
			angleSignal: 900000,
			stopped: false,
			crossed: 0,
		})
		for (let i = 0; i < 3; i++) positive = rotatorTick(positive, inputs)
		expect(positive).toEqual({ angle: 0, angleSignal: 0, stopped: true, crossed: 1 })
		expect(rotatorTick(state, { speed: -3600000, mode: 1, target: 0 })).toEqual({
			angle: 0,
			angleSignal: 0,
			stopped: true,
			crossed: 1,
		})
	})

	it('uses wrapped step endpoints, including for a full turn', () => {
		expect(rotatorTick(initial, { speed: 14400000, mode: 1, target: 50000 })).toEqual({
			angle: 350,
			angleSignal: 7100000,
			stopped: false,
			crossed: 0,
		})
	})

	it('uses float precision for targets and angle changes', () => {
		expect(rotatorTarget(900100)).toBe(Math.fround(90.01))
		const state = { angle: 0, angleSignal: 0, stopped: false, crossed: 0 }
		expect(rotatorTick(state, { speed: 1, mode: 0, target: 0 })).toEqual({
			angle: Math.fround(Math.fround(Math.fround(1 / 10000) * 0.25)),
			angleSignal: 0,
			stopped: false,
			crossed: 0,
		})
	})

	it('outputs the angle before normalization with 32-bit multiplication', () => {
		expect(rotatorAngleSignal(-0.1)).toBe(-10000)
		expect(rotatorAngleSignal(370.9)).toBe(3700000)
		expect(rotatorAngleSignal(214749)).toBe(-2147477296)
	})

	it('reports a negative angle before wrapping and uses the wrapped angle on the next tick', () => {
		const state = { angle: 0, angleSignal: 0, stopped: false, crossed: 0 }
		const inputs = { speed: -3600000, mode: 0, target: 0 }
		const first = rotatorTick(state, inputs)
		expect(first).toEqual({ angle: 270, angleSignal: -900000, stopped: false, crossed: 0 })
		expect(rotatorTick(first, inputs)).toEqual({
			angle: 180,
			angleSignal: 1800000,
			stopped: false,
			crossed: 0,
		})
	})

	it('does not move when speed is zero', () => {
		expect(rotatorTick(initial, { speed: 0, mode: 0, target: 0 })).toEqual(initial)
	})
})
