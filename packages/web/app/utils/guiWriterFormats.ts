export type GuiWriterFormat =
	| 'raw'
	| 'hexrgb'
	| 'hex'
	| 'rgb'
	| 'rgba'
	| 'hsv'
	| 'hsva'
	| 'div100'
	| 'div10000'
	| 'unicode'
	| 'pad3'
	| 'sign'
	| 'time'

const fixedDeltaTime = Math.fround(0.011)
const maxTimeSpanMilliseconds = 922337203685477
export const maxGuiWriterTimeTicks = Math.floor(maxTimeSpanMilliseconds / (fixedDeltaTime * 1000))

function byte(value: number): number {
	return Math.max(0, Math.min(255, value))
}

function hexByte(value: number): string {
	return value.toString(16).toUpperCase().padStart(2, '0')
}

function roundToEven(value: number): number {
	const floor = Math.floor(value)
	const fraction = value - floor
	return fraction === 0.5 ? floor + (floor % 2) : Math.round(value)
}

function hsvToRgb(hue: number, saturation: number, value: number): [number, number, number] {
	const f = Math.fround
	const h = f(f(hue / 360) * 6)
	const s = f(saturation / 255)
	const v = f(value / 255)
	const sector = Math.floor(h)
	const fraction = f(h - sector)
	const low = f(v * f(1 - s))
	const falling = f(v * f(1 - f(s * fraction)))
	const rising = f(v * f(1 - f(s * f(1 - fraction))))
	const channels: Array<[number, number, number]> = [
		[v, rising, low],
		[falling, v, low],
		[low, v, rising],
		[low, falling, v],
		[rising, low, v],
		[v, low, falling],
	]
	const rgb = channels[sector]
	if (!rgb) throw new RangeError('HSV sector is outside the expected range')
	return [
		roundToEven(f(rgb[0] * 255)),
		roundToEven(f(rgb[1] * 255)),
		roundToEven(f(rgb[2] * 255)),
	]
}

function formatColor(raw: number, hsv: boolean, alpha: boolean): string {
	let value = raw
	const opacity = alpha ? byte(value % 1000) : 255
	if (alpha) value = Math.trunc(value / 1000)
	const first = Math.trunc(value / 1000000) % 1000
	const second = byte(Math.trunc(value / 1000) % 1000)
	const third = byte(value % 1000)
	const channels = hsv
		? hsvToRgb(((first % 360) + 360) % 360, second, third)
		: [byte(first), second, third]
	return [...channels, ...(alpha ? [opacity] : [])].map(hexByte).join('')
}

function formatDecimal(raw: number, divisor: number, digits: number): string {
	return (raw / divisor).toFixed(digits).replace(/\.?0+$/, '')
}

function formatTime(raw: number): string {
	if (raw > maxGuiWriterTimeTicks) {
		throw new RangeError('GUI Writer time exceeds the TimeSpan range')
	}
	const totalMilliseconds = Math.trunc(Math.max(raw * fixedDeltaTime, 0) * 1000 + 0.5)
	const hours = Math.floor(totalMilliseconds / 3600000) % 24
	const minutes = Math.floor(totalMilliseconds / 60000) % 60
	const seconds = Math.floor(totalMilliseconds / 1000) % 60
	const milliseconds = totalMilliseconds % 1000
	const hourPart = hours ? `${String(hours).padStart(2, '0')}:` : ''
	return `${hourPart}${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(milliseconds).padStart(3, '0')}`
}

export function formatGuiWriterValue(raw: number, format: GuiWriterFormat): string {
	if (!Number.isSafeInteger(raw)) throw new RangeError('GUI Writer demo requires a safe integer')
	switch (format) {
		case 'hexrgb':
			return (BigInt(raw) & 0xffffffn).toString(16).toUpperCase().padStart(6, '0')
		case 'hex':
			return raw < 0 ? '00' : raw.toString(16).toUpperCase().padStart(2, '0')
		case 'rgb':
		case 'rgba':
		case 'hsv':
		case 'hsva':
			return formatColor(raw, format.startsWith('hsv'), format.endsWith('a'))
		case 'div100':
			return formatDecimal(raw, 100, 2)
		case 'div10000':
			return formatDecimal(raw, 10000, 4)
		case 'unicode':
			return raw < 0 || raw > 0x10ffff || (raw >= 0xd800 && raw <= 0xdfff)
				? ''
				: String.fromCodePoint(raw)
		case 'pad3':
			return raw < 0 ? `-${String(-raw).padStart(3, '0')}` : String(raw).padStart(3, '0')
		case 'sign':
			return raw > 0 ? `+${raw}` : String(raw)
		case 'time':
			return formatTime(raw)
		case 'raw':
			return String(raw)
	}
}
