import { Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'

import type { ForceInputs } from '../../app/utils/forceGiver'
import {
	forceTick,
	forceVector,
	initialVehicleState,
	wrapCoordinate,
} from '../../app/utils/forceGiver'

const inputs: ForceInputs = {
	trigger: 1,
	x: 10000,
	y: 0,
	z: 0,
	system: 'world',
	type: 'acceleration',
}
const gridSize = { w: 300, h: 300 }

describe('force giver', () => {
	it('applies acceleration at the demo tick and keeps moving after the trigger is disabled', () => {
		const first = forceTick(initialVehicleState(), inputs, gridSize)
		expect(first.velocity.x).toBeCloseTo(0.25)
		expect(first.position.x).toBeCloseTo(0.0625)
		const second = forceTick(first, { ...inputs, trigger: 0 }, gridSize)
		expect(second.velocity.x).toBeCloseTo(0.25)
		expect(second.position.x).toBeCloseTo(0.125)
	})

	it('uses vehicle mass for force and applies velocity change directly', () => {
		const force = forceTick(initialVehicleState(), { ...inputs, type: 'force' }, gridSize)
		const change = forceTick(
			initialVehicleState(),
			{ ...inputs, type: 'velocity change' },
			gridSize,
		)
		expect(force.velocity.x).toBeCloseTo(0.25 / 62)
		expect(change.velocity.x).toBe(1)
	})

	it('uses the vehicle orientation for local inputs and rejects an undefined velocity frame', () => {
		const state = initialVehicleState()
		state.orientation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2)
		const local = forceVector(state, { ...inputs, x: 0, z: 10000, system: 'local' })
		expect(local?.x).toBeCloseTo(1)
		expect(forceVector(state, { ...inputs, system: 'velocity' })).toBeUndefined()
	})

	it('applies an opposite force and wraps multiple crossings', () => {
		const moving = forceTick(initialVehicleState(), inputs, gridSize)
		const stopped = forceTick(moving, { ...inputs, x: -10000 }, gridSize)
		expect(stopped.velocity.lengthSq()).toBe(0)
		expect(wrapCoordinate(91, 30)).toBe(-29)
		expect(wrapCoordinate(-91, 30)).toBe(29)
	})

	it('wraps beyond the graphic edges while preserving velocity and orientation', () => {
		const state = initialVehicleState()
		state.position.set(150, 0, -150)
		state.velocity.set(4, 0, -4)
		const next = forceTick(state, { ...inputs, trigger: 0 }, gridSize)
		expect(next.position.x).toBe(-149)
		expect(next.position.z).toBe(149)
		expect(next.velocity.equals(state.velocity)).toBe(true)
		expect(next.orientation.equals(state.orientation)).toBe(true)

		state.velocity.set(0, 0, 0)
		const stationary = forceTick(state, { ...inputs, trigger: 0 }, gridSize)
		expect(stationary.position.x).toBe(150)
		expect(stationary.position.z).toBe(-150)

		state.position.set(-451, 0, 451)
		const multiple = forceTick(state, { ...inputs, trigger: 0 }, gridSize)
		expect(multiple.position.x).toBe(149)
		expect(multiple.position.z).toBe(-149)
	})

	it('uses the supplied grid dimensions independently for each axis', () => {
		const state = initialVehicleState()
		state.position.set(151, 0, -101)
		const next = forceTick(state, { ...inputs, trigger: 0 }, { w: 300, h: 200 })
		expect(next.position.x).toBe(-149)
		expect(next.position.z).toBe(99)
	})

	it('uses the principal inertia for angular impulse', () => {
		const state = forceTick(
			initialVehicleState(),
			{ ...inputs, system: 'world rotation', type: 'impulse' },
			gridSize,
		)
		expect(state.angularVelocity.x).toBeCloseTo(1 / 39.5, 4)
		expect(state.orientation.x).not.toBe(0)
	})

	it('applies oriented inertia and the tick duration to angular force and impulse', () => {
		const state = initialVehicleState()
		state.orientation.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2)
		const angular = { ...inputs, system: 'world rotation' } as const
		const impulse = forceTick(state, { ...angular, type: 'impulse' }, gridSize)
		const force = forceTick(state, { ...angular, type: 'force' }, gridSize)

		expect(impulse.angularVelocity.x).toBeCloseTo(0.0917, 3)
		expect(impulse.angularVelocity.y).toBeCloseTo(-0.00159, 4)
		expect(impulse.angularVelocity.z).toBeCloseTo(0, 4)
		expect(force.angularVelocity.x).toBeCloseTo(0.0917 * 0.25, 4)
		expect(force.angularVelocity.y).toBeCloseTo(-0.00159 * 0.25, 5)
		expect(force.angularVelocity.z).toBeCloseTo(0, 4)
	})

	it('applies angular acceleration and velocity change without inertia', () => {
		const state = initialVehicleState()
		state.orientation.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2)
		const angular = { ...inputs, system: 'local rotation' } as const
		const acceleration = forceTick(state, { ...angular, type: 'acceleration' }, gridSize)
		const change = forceTick(state, { ...angular, type: 'velocity change' }, gridSize)

		expect(acceleration.angularVelocity.x).toBeCloseTo(0)
		expect(acceleration.angularVelocity.y).toBeCloseTo(0)
		expect(acceleration.angularVelocity.z).toBeCloseTo(-0.25)
		expect(change.angularVelocity.x).toBeCloseTo(0)
		expect(change.angularVelocity.y).toBeCloseTo(0)
		expect(change.angularVelocity.z).toBeCloseTo(-1)
	})
})
