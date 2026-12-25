import { Matrix4, Quaternion, Vector3 } from 'three'

import type { Size } from './graphic2d'

export type ForceSystem = 'local' | 'world' | 'velocity' | 'local rotation' | 'world rotation'
export type ForceType = 'acceleration' | 'force' | 'impulse' | 'velocity change'
export type ForceInputs = {
	trigger: number
	x: number
	y: number
	z: number
	system: ForceSystem
	type: ForceType
}
export type VehicleState = {
	position: Vector3
	orientation: Quaternion
	velocity: Vector3
	angularVelocity: Vector3
}

const dt = 0.25
const mass = 62
const inertia = new Vector3(39.5, 45.1, 10.9)
const inertiaRotation = new Quaternion(0.01142, 0, 0.00002, 0.99993).normalize()

export function initialVehicleState(): VehicleState {
	return {
		position: new Vector3(),
		orientation: new Quaternion(),
		velocity: new Vector3(),
		angularVelocity: new Vector3(),
	}
}

export function wrapCoordinate(value: number, halfSize: number): number {
	if (value >= -halfSize && value <= halfSize) return value
	return ((((value + halfSize) % (halfSize * 2)) + halfSize * 2) % (halfSize * 2)) - halfSize
}

export function forceVector(state: VehicleState, inputs: ForceInputs): Vector3 | undefined {
	const vector = new Vector3(inputs.x, inputs.y, inputs.z).multiplyScalar(0.0001)
	if (inputs.system === 'local' || inputs.system === 'local rotation') {
		return vector.applyQuaternion(state.orientation)
	}
	if (inputs.system !== 'velocity') return vector
	if (state.velocity.lengthSq() === 0) return undefined

	const forward = state.velocity.clone().normalize()
	const up = Math.abs(forward.y) > 0.999 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
	const right = up.clone().cross(forward).normalize()
	up.crossVectors(forward, right)
	return vector.applyMatrix4(new Matrix4().makeBasis(right, up, forward))
}

export function forceTick(state: VehicleState, inputs: ForceInputs, gridSize: Size): VehicleState {
	const next: VehicleState = {
		position: state.position.clone(),
		orientation: state.orientation.clone(),
		velocity: state.velocity.clone(),
		angularVelocity: state.angularVelocity.clone(),
	}
	const force = inputs.trigger === 1 ? forceVector(state, inputs) : undefined
	if (force) {
		const angular = inputs.system.endsWith('rotation')
		if (inputs.type === 'force' || inputs.type === 'impulse') {
			if (angular) {
				const axes = state.orientation.clone().multiply(inertiaRotation)
				force.applyQuaternion(axes.clone().invert()).divide(inertia).applyQuaternion(axes)
			} else {
				force.divideScalar(mass)
			}
		}
		if (inputs.type === 'acceleration' || inputs.type === 'force') force.multiplyScalar(dt)
		if (angular) next.angularVelocity.add(force)
		else next.velocity.add(force)
	}

	next.position.addScaledVector(next.velocity, dt)
	next.position.x = wrapCoordinate(next.position.x, gridSize.w / 2)
	next.position.z = wrapCoordinate(next.position.z, gridSize.h / 2)
	const angularSpeed = next.angularVelocity.length()
	if (angularSpeed > 0) {
		const rotation = new Quaternion().setFromAxisAngle(
			next.angularVelocity.clone().divideScalar(angularSpeed),
			angularSpeed * dt,
		)
		next.orientation.premultiply(rotation).normalize()
	}
	return next
}

export function vehicleMoving(state: VehicleState): boolean {
	return state.velocity.lengthSq() > 0 || state.angularVelocity.lengthSq() > 0
}
