export type GuiWriterInputs = {
	v1: number
	v2: number
	v3: number
	v4: number
	display: number
	clear: number
}

export type GuiWriterState = {
	text: string
	visible: boolean
	previousClear: number
	clearPending: boolean
}

export function guiWriterText(inputs: GuiWriterInputs): string {
	return `The quick brown fox: ${inputs.v1} / ${inputs.v2} / ${inputs.v3} / ${inputs.v4}`
}

export function guiWriterTick(state: GuiWriterState, inputs: GuiWriterInputs): GuiWriterState {
	const visible = inputs.display > 0 || (state.visible && !state.clearPending)
	return {
		text: inputs.display > 0 ? guiWriterText(inputs) : state.text,
		visible,
		previousClear: inputs.clear,
		clearPending: inputs.clear > 0 && state.previousClear <= 0,
	}
}
