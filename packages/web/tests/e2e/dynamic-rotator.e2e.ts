import { expect } from '@playwright/test'

import { test } from '../support/browser'
import {
	expectJoinedPortFields,
	fieldLabel,
	openIsolatedLogicDemo,
	openSingleDemo,
} from '../support/logic-demo'

test('rotator scaled inputs use a fast step of 100', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 })
	await openSingleDemo(page, 'rotator')
	const rotator = page.getByTestId('rotator')
	const speed = rotator.getByLabel('S ÷10k')
	const target = rotator.getByLabel('T ÷10k')
	await speed.press('PageUp')
	await expect(speed).toHaveValue('100')
	await target.press('PageUp')
	await expect(target).toHaveValue('900100')
})

test('rotator ports remain compact and on separate rows', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openSingleDemo(page, 'rotator')
	const ports = page.getByTestId('rotator-ports')
	const inputs = page.getByTestId('rotator-inputs')
	const outputs = page.getByTestId('rotator-outputs')
	const bounds = await ports.boundingBox()
	const inputRow = await inputs.boundingBox()
	const outputRow = await outputs.boundingBox()
	if (!bounds || !inputRow || !outputRow) throw new Error('Missing rotator port rows')
	await expect(inputs.locator('input')).toHaveCount(3)
	await expect(outputs.locator('output')).toHaveCount(2)
	await expect(fieldLabel(inputs.getByLabel('M', { exact: true }).locator('..'))).toHaveCSS(
		'border-left-width',
		'0px',
	)
	await expect(fieldLabel(outputs.locator('output').nth(1).locator('..'))).toHaveCSS(
		'border-left-width',
		'0px',
	)
	await expectJoinedPortFields(inputs)
	await expectJoinedPortFields(outputs)
	expect(outputRow.y).toBeGreaterThanOrEqual(inputRow.y + inputRow.height)
	for (const row of [inputs, outputs]) {
		for (const field of await row.locator(':scope > *').all()) {
			const box = await field.boundingBox()
			if (!box) throw new Error('Missing rotator port field')
			expect(box.y).toBeCloseTo((row === inputs ? inputRow : outputRow).y, 0)
			expect(box.x).toBeGreaterThanOrEqual(bounds.x - 1)
			expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1)
		}
	}
	for (const field of [
		inputs.getByLabel('M', { exact: true }),
		outputs.locator('output').first(),
	]) {
		const box = await field.boundingBox()
		if (!box) throw new Error('Missing binary rotator field')
		expect(box.width).toBeLessThanOrEqual(60)
	}
	const mode = page.getByTestId('rotator-inputs').getByLabel('M', { exact: true })
	await expect(mode).toHaveCSS('width', '60px')
	await expect(mode).toHaveCSS('padding-left', '12px')
	for (const value of ['2', '-3']) {
		await mode.fill(value)
		await expect(mode).toHaveValue(value)
	}
})

test('rotator wraps complete fields with closed borders on narrow screens', async ({ page }) => {
	await page.setViewportSize({ width: 280, height: 900 })
	await openSingleDemo(page, 'rotator')
	const rotator = page.getByTestId('rotator')
	const speed = rotator.getByLabel('S ÷10k')
	const target = rotator.getByLabel('T ÷10k')
	const first = await speed.boundingBox()
	const last = await target.boundingBox()
	if (!first || !last) throw new Error('Missing rotator fields')
	expect(last.y).toBeGreaterThan(first.y)
	expect(last.x + last.width).toBeLessThanOrEqual(280)
	const targetLabel = fieldLabel(target.locator('..'))
	await expect(targetLabel).toHaveCSS('border-left-width', '1px')
	await expect(targetLabel).toHaveCSS('border-top-left-radius', '0px')
	await expect(targetLabel).toHaveCSS('border-bottom-left-radius', '8px')
	await page.setViewportSize({ width: 1440, height: 900 })
	await expect(targetLabel).toHaveCSS('border-left-width', '0px')
	await target.fill('1800000')
	await expect(rotator.getByTestId('rotator-target')).toHaveAttribute(
		'transform',
		'rotate(-180 120 120)',
	)
})

test('rotator stops on its target and resumes continuous rotation', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'rotator')
	const rotator = page.getByTestId('rotator')
	const gear = rotator.getByTestId('rotator-gear')
	const target = rotator.getByTestId('rotator-target')
	await expect(gear).toHaveAttribute('transform', 'rotate(0 120 120)')
	await expect(gear.getByTestId('rotator-zero')).toHaveAttribute('cx', '200')
	await expect(gear.getByTestId('rotator-zero')).toHaveAttribute('cy', '120')
	await expect(target).toHaveAttribute('transform', 'rotate(-90 120 120)')
	await rotator.getByLabel('M', { exact: true }).fill('1')
	await rotator.getByLabel('S ÷10k').fill('3600000')
	await page.clock.runFor(250)
	await expect(rotator.locator('output').first()).toHaveText('1')
	await expect(rotator.locator('output').nth(1)).toHaveText('900000')
	await expect(gear).toHaveAttribute('transform', 'rotate(-90 120 120)')
	await expect(target).toHaveAttribute('transform', 'rotate(-90 120 120)')
	const point = await gear.evaluate((element) => {
		const transform = (element as SVGGElement).transform.baseVal.consolidate()
		if (!transform) throw new Error('Missing zero marker transform')
		return new DOMPoint(200, 120).matrixTransform(transform.matrix).toJSON()
	})
	expect(point.x).toBeCloseTo(120, 2)
	expect(point.y).toBeCloseTo(40, 2)
	await page.clock.runFor(250)
	await expect(rotator.locator('output').first()).toHaveText('0')
	await rotator.getByLabel('M', { exact: true }).fill('2')
	await page.clock.runFor(250)
	await expect(rotator.locator('output').nth(1)).toHaveText('900000')
	await rotator.getByLabel('M', { exact: true }).fill('0')
	await page.clock.runFor(250)
	await expect(rotator.locator('output').nth(1)).toHaveText('1800000')
})

test('rotator does not pulse when crossing the target in continuous mode', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'rotator')
	const rotator = page.getByTestId('rotator')
	const output = rotator.locator('output')
	await rotator.getByLabel('S ÷10k').fill('3600000')
	await page.clock.runFor(250)
	await expect(output.first()).toHaveText('0')
	await expect(output.nth(1)).toHaveText('900000')
	await page.clock.runFor(750)
	await expect(output.nth(1)).toHaveText('3600000')
	await expect(rotator.getByTestId('rotator-gear')).toHaveAttribute(
		'transform',
		'rotate(0 120 120)',
	)
	await rotator.getByLabel('M', { exact: true }).fill('2')
	await page.clock.runFor(250)
	await expect(output.first()).toHaveText('0')
	await expect(output.nth(1)).toHaveText('900000')
})

test('rotator reports a negative angle before wrapping', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'rotator')
	const rotator = page.getByTestId('rotator')
	const output = rotator.locator('output').nth(1)
	const gear = rotator.getByTestId('rotator-gear')
	await rotator.getByLabel('S ÷10k').fill('-3600000')
	await page.clock.runFor(250)
	await expect(output).toHaveText('-900000')
	await expect(gear).toHaveAttribute('transform', 'rotate(-270 120 120)')
	await page.clock.runFor(250)
	await expect(output).toHaveText('1800000')
	await expect(gear).toHaveAttribute('transform', 'rotate(-180 120 120)')
})

test('rotator reports a full turn even when its visible angle does not change', async ({
	page,
}) => {
	await openIsolatedLogicDemo(page, 'rotator')
	const rotator = page.getByTestId('rotator')
	const output = rotator.locator('output').nth(1)
	const speed = rotator.getByLabel('S ÷10k')
	await speed.fill('14400000')
	await page.clock.runFor(250)
	await expect(output).toHaveText('3600000')
	await expect(rotator.getByTestId('rotator-gear')).toHaveAttribute(
		'transform',
		'rotate(0 120 120)',
	)
	await page.clock.runFor(500)
	await expect(output).toHaveText('3600000')
	await speed.fill('0')
	await page.clock.runFor(250)
	await expect(output).toHaveText('0')
})

test('rotator uses XY axes and a filled gear with an open center', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'rotator')
	const rotator = page.getByTestId('rotator')
	const gear = rotator.getByTestId('rotator-gear')
	const clip = rotator.locator('clipPath')
	const body = clip.locator('path')
	const fill = gear.locator('foreignObject')
	const zero = gear.getByTestId('rotator-zero')
	const center = gear.getByTestId('rotator-center')
	const target = rotator.getByTestId('rotator-target')
	const clipId = await clip.getAttribute('id')
	expect(clipId).toBeTruthy()
	await expect(fill).toHaveAttribute('clip-path', `url(#${clipId})`)
	await expect(fill.locator('div')).toHaveCSS(
		'background-image',
		'conic-gradient(from 90deg, rgb(255, 192, 203), rgb(128, 0, 128))',
	)
	await expect(body).not.toHaveAttribute('stroke')
	await expect(body).toHaveAttribute('fill-rule', 'evenodd')
	await expect(body).toHaveAttribute('clip-rule', 'evenodd')
	expect(
		await body.evaluate((element) => {
			const path = element as SVGPathElement
			return {
				center: path.isPointInFill(new DOMPoint(120, 120)),
				body: path.isPointInFill(new DOMPoint(165, 120)),
			}
		}),
	).toEqual({ center: false, body: true })
	await expect(zero).toHaveAttribute('fill', '#FF0000')
	await expect(center).toHaveAttribute('r', '2')
	await expect(center).toHaveAttribute('fill', '#4040FF')
	await expect(target).toHaveAttribute('stroke', '#2020FF')
	await expect(target).toHaveAttribute('x2', '200')
	await expect(target).toHaveAttribute('y2', '120')

	await rotator.getByLabel('S ÷10k').fill('-3600000')
	await page.clock.runFor(250)
	await expect(gear).toHaveAttribute('transform', 'rotate(-270 120 120)')
	const point = await gear.evaluate((element) => {
		const transform = (element as SVGGElement).transform.baseVal.consolidate()
		if (!transform) throw new Error('Missing zero marker transform')
		return new DOMPoint(200, 120).matrixTransform(transform.matrix).toJSON()
	})
	expect(point.x).toBeCloseTo(120, 2)
	expect(point.y).toBeCloseTo(200, 2)
})

test('rotator keeps its zero marker inside the tightly cropped SVG', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'rotator')
	const rotator = page.getByTestId('rotator')
	const svg = rotator.getByRole('img', { name: 'Gear with its zero position and target angle' })
	const marker = rotator.getByTestId('rotator-zero')
	async function markerBounds() {
		const viewport = await svg.boundingBox()
		const bounds = await marker.boundingBox()
		if (!viewport || !bounds) throw new Error('Missing rotator SVG or zero marker')
		expect(bounds.x).toBeGreaterThanOrEqual(viewport.x)
		expect(bounds.y).toBeGreaterThanOrEqual(viewport.y)
		expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.x + viewport.width)
		expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.y + viewport.height)
		return { bounds, viewport }
	}

	const { bounds: initial, viewport } = await markerBounds()
	expect(viewport.x + viewport.width - initial.x - initial.width).toBeLessThan(
		viewport.width * 0.05,
	)
	await rotator.getByLabel('S ÷10k').fill('-3600000')
	for (let i = 0; i < 3; i++) {
		await page.clock.runFor(250)
		await markerBounds()
	}
})
