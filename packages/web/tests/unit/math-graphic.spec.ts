import { describe, expect, test } from 'vitest'

import {
	getBounds,
	getCenter,
	getGridBounds,
	GraduationBuilder,
	majorGridStep,
} from '../../app/utils/graphic2d'
import { buildGraphic, getOperator, getOperator3 } from '../../app/utils/mathComputations'

describe('math graphic', () => {
	test.each([
		{
			index: 20,
			points: [
				[-10_000, -8415],
				[0, 0],
				[10_000, 8414],
			],
		},
		{
			index: 21,
			points: [
				[-10_000, 5403],
				[0, 10_000],
				[10_000, 5403],
			],
		},
		{
			index: 22,
			points: [
				[-10_000, -15575],
				[0, 0],
				[10_000, 15574],
			],
		},
		{
			index: 23,
			points: [
				[-10_001, 0],
				[-10_000, -15708],
				[0, 0],
				[10_000, 15707],
				[10_001, 0],
			],
		},
		{
			index: 24,
			points: [
				[-10_001, 0],
				[-10_000, 31415],
				[0, 15707],
				[10_000, 0],
				[10_001, 0],
			],
		},
		{
			index: 25,
			points: [
				[-10_000, -7854],
				[0, 0],
				[10_000, 7853],
			],
		},
		{
			index: 27,
			points: [
				[-1, 0],
				[0, 0],
				[10_000, 10_000],
				[40_000, 20_000],
			],
		},
	] as const)(
		'maps representative points on the graph for operator $index',
		({ index, points }) => {
			const makeGraphic = getOperator(index)?.graphic
			if (!makeGraphic) throw new Error(`Missing graphic for operator ${index}`)

			const graphic = buildGraphic(makeGraphic(0, 0), 400, 320)
			for (const [x, y] of points) {
				expect(graphic.point(x).value).toEqual({ x, y })
			}
		},
	)

	test.each([
		{ index: 18, atTen: 0, negativeAtTen: 0 },
		{ index: 19, atTen: 10, negativeAtTen: -10 },
	])(
		'updates the periodic graph for operator $index when B changes',
		({ index, atTen, negativeAtTen }) => {
			const makeGraphic = getOperator(index)?.graphic
			if (!makeGraphic) throw new Error(`Missing graphic for operator ${index}`)

			const positive = makeGraphic(0, 10)
			const larger = makeGraphic(0, 20)
			const negative = makeGraphic(0, -10)
			const zero = makeGraphic(0, 0)
			expect([positive.minX, positive.maxX, positive.minY, positive.maxY]).toEqual([
				-20, 20, 0, 10,
			])
			expect([negative.minX, negative.maxX, negative.minY, negative.maxY]).toEqual([
				-20, 20, -10, 0,
			])
			expect([zero.minX, zero.maxX, zero.minY, zero.maxY]).toEqual([-50, 50, 0, 50])
			expect([positive.point(5), positive.point(10), positive.point(15)]).toEqual([
				5,
				atTen,
				5,
			])
			expect(positive.point(-5)).toBe(5)
			expect([negative.point(5), negative.point(10), negative.point(15)]).toEqual([
				-5,
				negativeAtTen,
				-5,
			])
			expect(negative.point(-5)).toBe(-5)
			expect(zero.point(15)).toBe(0)
			expect(larger.point(15)).toBe(15)
			expect(buildGraphic(larger, 400, 320).paths[0]?.d).not.toBe(
				buildGraphic(positive, 400, 320).paths[0]?.d,
			)
		},
	)

	test.each([
		{ index: 15, x: 10, base: 10, otherBase: 100, unitBase: 1 },
		{ index: 29, x: 100_000, base: 100_000, otherBase: 1_000_000, unitBase: 10_000 },
	])(
		'updates the logarithm graph for operator $index when B changes',
		({ index, x, base, otherBase, unitBase }) => {
			const makeGraphic = getOperator(index)?.graphic
			if (!makeGraphic) throw new Error(`Missing graphic for operator ${index}`)

			const graphic = makeGraphic(0, base)
			const other = makeGraphic(0, otherBase)
			expect(graphic.point(x)).toBe(10_000)
			expect(other.point(x)).toBe(5_000)
			expect(graphic.point(0)).toBe(0)
			expect(graphic.point(-1)).toBe(0)
			for (const invalidBase of [-1, 0, unitBase]) {
				expect(makeGraphic(0, invalidBase).point(x)).toBe(0)
			}
			expect(buildGraphic(other, 400, 320).paths[0]?.d).not.toBe(
				buildGraphic(graphic, 400, 320).paths[0]?.d,
			)
		},
	)

	test.each([
		{ index: 1, atQuarter: -100, reversedAtQuarter: 100 },
		{ index: 2, atQuarter: -138, reversedAtQuarter: 137 },
	])(
		'updates interpolation graph $index when its endpoints change',
		({ index, atQuarter, reversedAtQuarter }) => {
			const makeGraphic = getOperator3(index)?.graphic
			if (!makeGraphic) throw new Error(`Missing graphic for operator ${index}`)

			const graphic = makeGraphic(-200, 200, 0)
			const changedStart = makeGraphic(-400, 200, 0)
			const changedEnd = makeGraphic(-200, 400, 0)
			expect([graphic.minX, graphic.maxX, graphic.minY, graphic.maxY]).toEqual([
				0, 10_000, -200, 200,
			])
			expect([graphic.point(-1), graphic.point(0), graphic.point(2_500)]).toEqual([
				-200,
				-200,
				atQuarter,
			])
			expect([graphic.point(10_000), graphic.point(10_001)]).toEqual([200, 200])
			expect(changedStart.point(0)).toBe(-400)
			expect(changedEnd.point(10_000)).toBe(400)
			expect(makeGraphic(200, -200, 0).point(2_500)).toBe(reversedAtQuarter)
			const originalPath = buildGraphic(graphic, 400, 320).paths[0]?.d
			expect(buildGraphic(changedStart, 400, 320).paths[0]?.d).not.toBe(originalPath)
			expect(buildGraphic(changedEnd, 400, 320).paths[0]?.d).not.toBe(originalPath)
		},
	)

	test.each([1, 2])(
		'keeps reversed interpolation endpoints within the graph for operator %i',
		(index) => {
			const definition = getOperator3(index)?.graphic?.(10_000, 0, 0)
			expect(definition).toBeDefined()
			if (!definition) return

			const graphic = buildGraphic(definition, 400, 320)
			for (const x of [0, 10_000]) {
				const point = graphic.point(x)
				expect(point.y).toBeGreaterThanOrEqual(0)
				expect(point.y).toBeLessThanOrEqual(graphic.props.height)
			}
		},
	)

	test('maps values and SVG coordinates consistently for a non-square graph', () => {
		const graphic = buildGraphic(
			{ minX: -100, maxX: 100, minY: -200, maxY: 200, point: (x: number) => x * 2 },
			400,
			200,
		)
		const point = graphic.point(25)
		expect(point.value).toEqual({ x: 25, y: 50 })
		const svgPoint = graphic.pointSvg(100)
		expect(svgPoint.x).toBe(100)
		expect(svgPoint.value.y).toBe(svgPoint.value.x * 2)
		expect(svgPoint.y).toBe(
			Math.floor(svgPoint.center.y - svgPoint.value.y / (graphic.props.vScale ?? 1)),
		)
		expect(graphic.props.width).toBe(400)
		expect(graphic.props.height).toBe(200)
	})

	test('rounds SVG input before computing the point and its coordinates', () => {
		const graphic = buildGraphic(
			{ minX: -100, maxX: 100, minY: -200, maxY: 200, point: (x: number) => x * 2 },
			400,
			200,
		)
		const center = graphic.point(0).center.x
		const scale = graphic.props.hScale ?? 1
		for (const [value, expected] of [
			[1.49, 1],
			[1.51, 2],
			[-1.49, -1],
			[-1.51, -2],
		] as const) {
			const hovered = graphic.pointSvg(center + value / scale)
			expect(hovered).toEqual(graphic.point(expected))
			expect(hovered.value).toEqual({ x: expected, y: expected * 2 })
		}
	})

	test('rounds large graduations to the nearest value while keeping the maximum visible', () => {
		const graphic = buildGraphic(
			{ minX: 0, maxX: 152345698, minY: 0, maxY: 152345698, point: (x: number) => x },
			200,
			200,
		)
		const props = graphic.props
		const size = { x: props.width, y: props.height }
		const center = getCenter(size, { x: props.hOffset ?? 0, y: props.vOffset ?? 0 })
		const bounds = getBounds(size, { x: props.hMargin ?? 0, y: props.vMargin ?? 0 })
		const builder = new GraduationBuilder(
			size,
			{ x: props.hScale ?? 1, y: props.vScale ?? 1 },
			center,
			bounds,
		)
		expect(builder.makeHGraduations(100).map((g) => g.value)).toEqual([150000000])
		expect(152345698 / (props.hScale ?? 1) + center.x).toBeLessThanOrEqual(bounds.right)
		expect(builder.makeVGraduations(100).map((g) => g.value)).toEqual([110000000])
	})

	test('rounds upwards when the nearest scale would clip the range', () => {
		const max = 152345698
		const graphic = buildGraphic(
			{ minX: 0, maxX: max, minY: 0, maxY: max, point: (x: number) => x },
			1200,
			900,
		)
		const { hScale, hOffset, width } = graphic.props
		expect(hScale).toBe(200000)
		expect(width / 2 + (hOffset ?? 0) + max / (hScale ?? 1)).toBeLessThanOrEqual(width - 10)
	})

	test.each([
		{ width: 1200, height: 900, min: 0, max: 152345698 },
		{ width: 1200, height: 900, min: -152345698, max: 152345698 },
		{ width: 2000, height: 1200, min: -9999999, max: 9999999 },
		{ width: 400, height: 200, min: -100, max: 100 },
		{ width: 12000, height: 200, min: 0, max: 100 },
		{ width: 24000, height: 200, min: 0, max: 100 },
		{ width: 24000, height: 400, min: -152345698, max: 152345698 },
	])(
		'keeps every visible graduation concise for $width × $height',
		({ width, height, min, max }) => {
			const graphic = buildGraphic(
				{ minX: min, maxX: max, minY: min, maxY: max, point: (x: number) => x },
				width,
				height,
			)
			const props = graphic.props
			const size = { x: width, y: height }
			const center = getCenter(size, { x: props.hOffset ?? 0, y: props.vOffset ?? 0 })
			const bounds = getBounds(size, { x: props.hMargin ?? 0, y: props.vMargin ?? 0 })
			const builder = new GraduationBuilder(
				size,
				{ x: props.hScale ?? 1, y: props.vScale ?? 1 },
				center,
				getGridBounds(center, bounds),
			)
			for (const { value } of [
				...builder.makeHGraduations(majorGridStep),
				...builder.makeVGraduations(majorGridStep),
			]) {
				expect(String(Math.abs(value)).replace(/0+$/, '').length).toBeLessThanOrEqual(2)
			}
			expect(center.x + min / (props.hScale ?? 1)).toBeGreaterThanOrEqual(bounds.left)
			expect(center.x + max / (props.hScale ?? 1)).toBeLessThanOrEqual(bounds.right)
			expect(center.y - max / (props.vScale ?? 1)).toBeGreaterThanOrEqual(bounds.top)
			expect(center.y - min / (props.vScale ?? 1)).toBeLessThanOrEqual(bounds.bottom)
		},
	)
})
