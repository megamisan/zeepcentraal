import { describe, expect, it } from 'vitest'

import { formatGuiWriterValue, maxGuiWriterTimeTicks } from '../../app/utils/guiWriterFormats'

describe('GUI Writer formats', () => {
	it('masks RGB hex and preserves the hexadecimal byte format rules', () => {
		expect(formatGuiWriterValue(-1, 'hexrgb')).toBe('FFFFFF')
		expect(formatGuiWriterValue(0x1000000, 'hexrgb')).toBe('000000')
		expect(formatGuiWriterValue(-1, 'hex')).toBe('00')
		expect(formatGuiWriterValue(256, 'hex')).toBe('100')
	})

	it('formats decimal RGB and alpha components as HTML hexadecimal without a hash', () => {
		expect(formatGuiWriterValue(255128064, 'rgb')).toBe('FF8040')
		expect(formatGuiWriterValue(255128064128, 'rgba')).toBe('FF804080')
		expect(formatGuiWriterValue(999999999, 'rgb')).toBe('FFFFFF')
		expect(formatGuiWriterValue(-1, 'rgba')).toBe('00000000')
	})

	it('wraps hue, clamps components and converts HSV to RGB', () => {
		expect(formatGuiWriterValue(120255255, 'hsv')).toBe('00FF00')
		expect(formatGuiWriterValue(480255255, 'hsv')).toBe('00FF00')
		expect(formatGuiWriterValue(300255255128, 'hsva')).toBe('FF00FF80')
	})

	it('formats decimals, padding, signs and valid Unicode', () => {
		expect(formatGuiWriterValue(12000, 'div100')).toBe('120')
		expect(formatGuiWriterValue(-1234, 'div10000')).toBe('-0.1234')
		expect(formatGuiWriterValue(-4, 'pad3')).toBe('-004')
		expect(formatGuiWriterValue(4, 'sign')).toBe('+4')
		expect(formatGuiWriterValue(0x1f600, 'unicode')).toBe('😀')
		expect(formatGuiWriterValue(0xd800, 'unicode')).toBe('')
	})

	it('formats tick durations using TimeSpan components and clamps negatives to zero', () => {
		expect(formatGuiWriterValue(0, 'time')).toBe('00:00.000')
		expect(formatGuiWriterValue(1, 'time')).toBe('00:00.011')
		expect(formatGuiWriterValue(900, 'time')).toBe('00:09.900')
		expect(formatGuiWriterValue(-900, 'time')).toBe('00:00.000')
		expect(formatGuiWriterValue(Number.MIN_SAFE_INTEGER, 'time')).toBe('00:00.000')
		expect(formatGuiWriterValue(327272, 'time')).toBe('59:59.992')
		expect(formatGuiWriterValue(327273, 'time')).toBe('01:00:00.003')
		expect(formatGuiWriterValue(7854545, 'time')).toBe('23:59:59.995')
		expect(formatGuiWriterValue(7854546, 'time')).toBe('00:00.006')
		expect(formatGuiWriterValue(10000000, 'time')).toBe('06:33:19.999')
		expect(() => formatGuiWriterValue(maxGuiWriterTimeTicks, 'time')).not.toThrow()
		expect(() => formatGuiWriterValue(maxGuiWriterTimeTicks + 1, 'time')).toThrow(RangeError)
	})

	it('rejects values that cannot be represented safely', () => {
		expect(() => formatGuiWriterValue(Number.MAX_SAFE_INTEGER + 1, 'hex')).toThrow(RangeError)
	})
})
