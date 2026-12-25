export type MoverInputs = { move: number; reverse: number; invert: number }
export type MoverState = {
	progress: number
	direction: -1 | 0 | 1
	target: number
	start: number
	previous: MoverInputs
}

export function initialMoverState(): MoverState {
	return {
		progress: 0,
		direction: 0,
		target: 0,
		start: 0,
		previous: { move: 0, reverse: 0, invert: 0 },
	}
}

function rising(current: number, previous: number): boolean {
	return current > 0 && previous <= 0
}

export function moverTick(state: MoverState, inputs: MoverInputs, speed: number): MoverState {
	let direction = state.direction
	let progress = state.progress
	let target = 0
	let start = 0
	if (direction === 0) {
		if (progress <= 0 && rising(inputs.move, state.previous.move)) direction = 1
		else if (progress >= 1 && rising(inputs.reverse, state.previous.reverse)) direction = -1
	} else if (rising(inputs.invert, state.previous.invert)) {
		direction = direction === 1 ? -1 : 1
	}

	if (direction !== 0 && speed > 0) {
		progress += direction * speed * 0.25
		if (direction === 1 && progress >= 1) {
			progress = 1
			target = 1
			direction = 0
		} else if (direction === -1 && progress <= 0) {
			progress = 0
			start = 1
			direction = 0
		}
	}
	return { progress, direction, target, start, previous: { ...inputs } }
}

export function moverPosition(progress: number): number {
	return Math.max(0, Math.min(1, progress))
}
