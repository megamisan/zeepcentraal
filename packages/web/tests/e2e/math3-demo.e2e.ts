import { expect } from '@playwright/test'

import { test } from '../support/browser'
import { fieldControl, fieldLabel, openSingleDemo } from '../support/logic-demo'

test('Math3 wraps complete fields on narrow screens', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 900 })
	await openSingleDemo(page, 'math3')
	const demo = page.getByTestId('math3')
	const a = demo.getByLabel('A', { exact: true })
	const c = demo.getByLabel('C ÷10k')
	const aBox = await a.boundingBox()
	const cBox = await c.boundingBox()
	if (!aBox || !cBox) throw new Error('Missing Math3 fields')
	expect(cBox.y).toBeGreaterThan(aBox.y)
	expect(cBox.x + cBox.width).toBeLessThanOrEqual(320)
	const cField = c.locator('..')
	await expect(fieldLabel(cField)).toHaveCSS('border-left-width', '1px')
	await expect(fieldLabel(cField)).toHaveCSS('border-top-left-radius', '0px')
	await expect(fieldLabel(cField)).toHaveCSS('border-top-width', '0px')
	await expect(fieldControl(cField)).toHaveCSS('border-top-width', '0px')
	const aField = a.locator('..')
	const bField = demo.getByLabel('B', { exact: true }).locator('..')
	const [aBounds, bBounds, cBounds] = await Promise.all([
		aField.boundingBox(),
		bField.boundingBox(),
		cField.boundingBox(),
	])
	if (!aBounds || !bBounds || !cBounds) throw new Error('Missing Math3 fields')
	expect(bBounds.y).toBeCloseTo(aBounds.y, 0)
	expect(cBounds.y).toBeCloseTo(aBounds.y + aBounds.height, 0)
	expect(cBounds.x).toBeCloseTo(aBounds.x, 0)
	await c.fill('5000')
	await expect(c).toHaveValue('5000')
})

test('Math3 joins fields with single borders on desktop and updates on resize', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openSingleDemo(page, 'math3')
	const demo = page.getByTestId('math3')
	const fields = ['A', 'B', 'C ÷10k'].map((name) =>
		demo.getByLabel(name, { exact: true }).locator('..'),
	)
	const [a, b, c] = fields
	if (!a || !b || !c) throw new Error('Missing Math3 fields')
	await expect
		.poll(async () => [
			await fieldControl(a).evaluate((el) => getComputedStyle(el).borderRightWidth),
			await fieldLabel(b).evaluate((el) => getComputedStyle(el).borderLeftWidth),
			await fieldControl(b).evaluate((el) => getComputedStyle(el).borderRightWidth),
			await fieldLabel(c).evaluate((el) => getComputedStyle(el).borderLeftWidth),
		])
		.toEqual(['1px', '0px', '1px', '0px'])
	await expect(fieldLabel(a)).toHaveCSS('border-top-left-radius', '8px')
	await expect(fieldControl(a)).toHaveCSS('border-top-right-radius', '0px')
	await expect(fieldControl(c)).toHaveCSS('border-top-right-radius', '8px')
	await page.setViewportSize({ width: 320, height: 900 })
	await expect(fieldLabel(c)).toHaveCSS('border-left-width', '1px')
	await expect(fieldLabel(c)).toHaveCSS('border-top-left-radius', '0px')
	await expect(fieldLabel(c)).toHaveCSS('border-top-width', '0px')
	await page.setViewportSize({ width: 1440, height: 900 })
	await expect(fieldLabel(c)).toHaveCSS('border-left-width', '0px')
})

test('selecting a graph point updates C and the interpolation result', async ({ page }) => {
	await openSingleDemo(page, 'math3')
	const demo = page.getByTestId('math3')
	await demo.getByLabel('B', { exact: true }).fill('10000')
	const svg = demo.locator('svg')
	const hover = svg.locator('g.text-white')
	await svg.scrollIntoViewIfNeeded()
	const box = await svg.boundingBox()
	if (!box) throw new Error('Missing Math3 graphic')
	const x = box.x + box.width * 0.6
	const y = box.y + box.height * 0.5
	await page.mouse.move(x, y)
	await expect(hover.locator('text')).toHaveCount(2)
	const hoveredX = await hover.locator('text').first().textContent()
	if (!hoveredX) throw new Error('Missing hovered x value')
	const selected = Number(hoveredX.replaceAll(',', '').trim())
	expect(selected).toBeGreaterThan(0)
	expect(selected).toBeLessThan(10_000)
	await page.mouse.click(x, y)
	await expect(demo.getByLabel('C ÷10k')).toHaveValue(String(selected))
	await expect(
		demo.getByText('R', { exact: true }).locator('xpath=following-sibling::span'),
	).toHaveText(String(selected))
})
