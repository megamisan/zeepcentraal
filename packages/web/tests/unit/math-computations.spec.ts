import { describe, expect, it } from 'vitest'

import { clamped, getOperator, getOperator3 } from '../../app/utils/mathComputations'

describe('math operators', () => {
	it.each([
		[1, 'Addition', '+', 7, 3, 10],
		[2, 'Subtraction', '−', 7, 3, 4],
		[3, 'Multiplication', '×', -7, 3, -21],
		[4, 'Division', '÷', -7, 3, -3],
		[5, 'Modulo', '%', -7, 3, -1],
		[6, 'Less than', '<', 2, 3, 1],
		[7, 'Greater than', '>', 2, 3, 0],
		[8, 'Less than or equal', '≤', 3, 3, 1],
		[9, 'Greater than or equal', '≥', 3, 3, 1],
		[10, 'Equal', '==', 3, 3, 1],
		[11, 'Not equal', '!=', 2, 3, 1],
		[12, 'Minimum', 'Min', 2, 3, 2],
		[13, 'Maximum', 'Max', 2, 3, 3],
		[14, 'Power', 'Pow', 3, 3, 27],
		[15, 'Logarithm', 'Log', 10, 10, 10_000],
		[16, 'Absolute value', 'Abs', -7, 0, 7],
		[17, 'Sign', 'Sign', -7, 0, -1],
		[18, 'Repeat', 'Repeat', -5, 10, 5],
		[19, 'PingPong', 'PingPong', 15, 10, 5],
		[20, 'Sine', 'Sin', 10_000, 0, 8414],
		[21, 'Cosine', 'Cos', 10_000, 0, 5403],
		[22, 'Tangent', 'Tan', -10_000, 0, -15575],
		[23, 'Arcsine', 'Asin', 10_000, 0, 15707],
		[24, 'Arccosine', 'Acos', -10_000, 0, 31415],
		[25, 'Arctangent', 'Atan', -10_000, 0, -7854],
		[26, 'Two-argument arctangent', 'Atan2', 10_000, 0, 15707],
		[27, 'Square root', 'Sqrt', 40_000, 0, 20_000],
		[28, 'Scaled division', '÷ ×10000', -1, 4, -2500],
		[29, 'Logarithm', "Log'", 100_000, 100_000, 10_000],
	] as const)(
		'operator %i (%s) computes the advertised operation',
		(index, label, symbol, a, b, result) => {
			const operator = getOperator(index)
			expect(operator?.label).toBe(label)
			expect(operator?.symbol).toBe(symbol)
			expect(operator?.execute(a, b)).toBe(result)
		},
	)

	it.each([4, 5, 18, 19, 28])('operator %i returns zero for a zero divisor', (index) => {
		expect(getOperator(index)?.execute(-7, 0)).toBe(0)
	})

	it.each([
		[6, [1, 0, 0]],
		[7, [0, 0, 1]],
		[8, [1, 1, 0]],
		[9, [0, 1, 1]],
		[10, [0, 1, 0]],
		[11, [1, 0, 1]],
	] as const)('comparison %i handles less, equal and greater inputs', (index, expected) => {
		const operator = getOperator(index)
		expect([2, 3, 4].map((a) => operator?.execute(a, 3))).toEqual(expected)
	})

	it.each([
		[15, 0, 10],
		[15, -1, 10],
		[15, 10, 0],
		[15, 10, 1],
		[29, 0, 100_000],
		[29, -1, 100_000],
		[29, 100_000, 0],
		[29, 100_000, 10_000],
	] as const)('logarithm %i returns zero for invalid inputs %i, %i', (index, a, b) => {
		expect(getOperator(index)?.execute(a, b)).toBe(0)
	})

	it.each([
		[23, -10_001],
		[23, 10_001],
		[24, -10_001],
		[24, 10_001],
		[27, -1],
	] as const)('operator %i returns zero outside its domain at %i', (index, a) => {
		expect(getOperator(index)?.execute(a, 0)).toBe(0)
	})

	it.each([
		[14, 2, 1024],
		[14, 0, -1],
	] as const)('power returns zero for a non-finite result (%i, %i, %i)', (index, a, b) => {
		expect(getOperator(index)?.execute(a, b)).toBe(0)
	})

	it.each([
		[18, -5, -10, -5],
		[19, 15, -10, -5],
		[19, -15, 10, 5],
	] as const)('operator %i handles signed periodic input %i, %i', (index, a, b, result) => {
		expect(getOperator(index)?.execute(a, b)).toBe(result)
	})

	it('clamps multiplication to the signed 64-bit bounds', () => {
		const min = -(2n ** 63n)
		const max = 2n ** 63n - 1n
		expect(clamped(min - 1n)).toBe(min)
		expect(clamped(max + 1n)).toBe(max)
		expect(getOperator(3)?.execute(2 ** 32, 2 ** 32)).toBe(Number(max))
		expect(getOperator(3)?.execute(-(2 ** 32), 2 ** 32)).toBe(Number(min))
	})

	it('clamps finite power overflow to the signed 64-bit maximum', () => {
		expect(getOperator(14)?.execute(2, 64)).toBe(Number(2n ** 63n - 1n))
	})

	it.each([0, 30, -1])('does not select an operator for invalid index %i', (index) => {
		expect(getOperator(index)).toBeUndefined()
	})
})

describe('three-input math operators', () => {
	it.each([
		[1, 'Linear interpolation (LERP)', 'lerp', 2500],
		[2, 'Smooth linear interpolation (Smooth LERP)', 'smoothlerp', 1562],
	] as const)(
		'operator %i (%s) computes the advertised interpolation',
		(index, label, symbol, result) => {
			const operator = getOperator3(index)
			expect(operator?.label).toBe(label)
			expect(operator?.symbol).toBe(symbol)
			expect(operator?.execute(0, 10_000, 2500)).toBe(result)
		},
	)

	it.each([1, 2])('operator %i clamps interpolation outside the input range', (index) => {
		const operator = getOperator3(index)
		expect(operator?.execute(100, -100, -1)).toBe(100)
		expect(operator?.execute(100, -100, 0)).toBe(100)
		expect(operator?.execute(100, -100, 10_000)).toBe(-100)
		expect(operator?.execute(100, -100, 10_001)).toBe(-100)
	})

	it.each([0, 3, -1])('does not select an operator for invalid index %i', (index) => {
		expect(getOperator3(index)).toBeUndefined()
	})
})
