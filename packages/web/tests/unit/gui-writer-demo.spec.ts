import { describe, expect, it } from 'vitest'

import type { GuiWriterInputs, GuiWriterState } from '../../app/utils/guiWriterDemo'
import { guiWriterText, guiWriterTick } from '../../app/utils/guiWriterDemo'

const inputs: GuiWriterInputs = { v1: 1, v2: 2, v3: 3, v4: 4, display: 0, clear: 0 }
const initial: GuiWriterState = {
	text: guiWriterText(inputs),
	visible: false,
	previousClear: 0,
	clearPending: false,
}

describe('GUI Writer input demo', () => {
	it('writes raw inputs while display is positive and retains the last text when disabled', () => {
		const written = guiWriterTick(initial, { ...inputs, display: 1 })
		expect(written.visible).toBe(true)
		expect(written.text).toBe('The quick brown fox: 1 / 2 / 3 / 4')
		const disabled = guiWriterTick(written, { ...inputs, v1: 9 })
		expect(disabled.visible).toBe(true)
		expect(disabled.text).toBe(written.text)
	})

	it('clears on the next tick but active display immediately writes the line again', () => {
		const active = { ...inputs, display: 1, clear: 1 }
		const pending = guiWriterTick(initial, active)
		expect(pending.clearPending).toBe(true)
		const rewritten = guiWriterTick(pending, active)
		expect(rewritten.visible).toBe(true)
		expect(rewritten.clearPending).toBe(false)
	})

	it('clears a retained line on the next tick when display is disabled', () => {
		const written = guiWriterTick(initial, { ...inputs, display: 1 })
		const pending = guiWriterTick(written, { ...inputs, clear: 1 })
		expect(pending.visible).toBe(true)
		const cleared = guiWriterTick(pending, { ...inputs, clear: 1 })
		expect(cleared.visible).toBe(false)
		expect(cleared.text).toBe(written.text)
	})
})
