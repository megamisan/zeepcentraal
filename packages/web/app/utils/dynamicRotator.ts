export type RotatorInputs = {
	speed: number
	mode: number
	target: number
}

export type RotatorState = {
	angle: number
	angleSignal: number
	stopped: boolean
	crossed: number
}

export function normalizeAngle(angle: number): number {
	return ((angle % 360) + 360) % 360
}

function repeatAngle(angle: number): number {
	const turns = Math.floor(Math.fround(angle / 360))
	return Math.max(0, Math.min(360, Math.fround(angle - Math.fround(turns * 360))))
}

export function rotatorTarget(signal: number): number {
	return repeatAngle(Math.fround(Math.fround(signal) / 10000))
}

export function rotatorAngleSignal(angle: number): number {
	return Math.imul(Math.floor(angle), 10000)
}

export function rotatorTick(state: RotatorState, inputs: RotatorInputs): RotatorState {
	const target = rotatorTarget(inputs.target)
	let stopped = inputs.mode === 0 ? false : state.stopped
	const speed = Math.fround(Math.fround(inputs.speed) / 10000)
	let angle = stopped ? state.angle : Math.fround(state.angle + Math.fround(speed * 0.25))
	let crossed = 0
	if (inputs.mode === 1 && angle !== state.angle) {
		const previous = repeatAngle(Math.fround(repeatAngle(state.angle) - target))
		const current = repeatAngle(Math.fround(repeatAngle(angle) - target))
		if (angle > state.angle ? current < previous : current > previous) {
			angle = target
			stopped = true
			crossed = 1
		}
	}
	return { angle: repeatAngle(angle), angleSignal: rotatorAngleSignal(angle), stopped, crossed }
}
