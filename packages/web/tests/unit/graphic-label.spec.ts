// @vitest-environment happy-dom
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

import { useGraphicLabel } from '../../app/composables/useGraphicLabel'

const Label = defineComponent({
	setup() {
		const { element } = useGraphicLabel(() => ({
			anchor: { x: 50, y: 50 },
			horizontal: 'center',
			vertical: 'center',
			bounds: { left: 0, right: 100, top: 0, bottom: 100 },
			text: 'Label',
		}))
		return () => h('svg', [h('text', { ref: element }, 'Label')])
	},
})

const observers: FakeResizeObserver[] = []
class FakeResizeObserver {
	observe = vi.fn()
	unobserve = vi.fn()
	disconnect = vi.fn()

	constructor() {
		observers.push(this)
	}
}

let wrapper: VueWrapper | undefined
let fontEvents: EventTarget
let originalFonts: PropertyDescriptor | undefined
let requestFrame: ReturnType<typeof vi.fn>
let cancelFrame: ReturnType<typeof vi.fn>

beforeEach(() => {
	observers.length = 0
	fontEvents = new EventTarget()
	originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts')
	Object.defineProperty(document, 'fonts', { configurable: true, value: fontEvents })
	requestFrame = vi.fn().mockReturnValue(73)
	cancelFrame = vi.fn()
	vi.stubGlobal('ResizeObserver', FakeResizeObserver)
	vi.stubGlobal('requestAnimationFrame', requestFrame)
	vi.stubGlobal('cancelAnimationFrame', cancelFrame)
})

afterEach(() => {
	wrapper?.unmount()
	wrapper = undefined
	if (originalFonts) Object.defineProperty(document, 'fonts', originalFonts)
	else Reflect.deleteProperty(document, 'fonts')
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

async function mountLabel() {
	wrapper = mount(Label, { attachTo: document.body })
	await nextTick()
	return wrapper
}

describe('graphic label cleanup', () => {
	it('disconnects the SVG resize observer on unmount', async () => {
		const label = await mountLabel()
		const observer = observers[0]
		if (!observer) throw new Error('Missing resize observer')
		expect(observer.observe).toHaveBeenCalledWith(label.get('svg').element)
		observer.disconnect.mockClear()
		label.unmount()
		wrapper = undefined
		expect(observer.disconnect).toHaveBeenCalledOnce()
	})

	it('cancels the pending measurement frame on unmount', async () => {
		const label = await mountLabel()
		expect(requestFrame).toHaveBeenCalled()
		cancelFrame.mockClear()
		label.unmount()
		wrapper = undefined
		expect(cancelFrame).toHaveBeenCalledWith(73)
	})

	it('removes the font listener on unmount', async () => {
		const label = await mountLabel()
		requestFrame.mockClear()
		fontEvents.dispatchEvent(new Event('loadingdone'))
		expect(requestFrame).toHaveBeenCalledOnce()
		label.unmount()
		wrapper = undefined
		requestFrame.mockClear()
		fontEvents.dispatchEvent(new Event('loadingdone'))
		expect(requestFrame).not.toHaveBeenCalled()
	})
})
