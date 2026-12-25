import { expect } from '@playwright/test'

import { test } from '../support/browser'
import { expectJoinedPortFields, fieldLabel, openIsolatedLogicDemo } from '../support/logic-demo'

test('GUI Writer groups value ports in a two-row block above D and C', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openIsolatedLogicDemo(page, 'gui-input')
	const ports = page.getByTestId('gui-writer-ports')
	const values = page.getByTestId('gui-writer-values')
	const controls = page.getByTestId('gui-writer-controls')
	const rows = values.locator(':scope > div')
	await expect(rows).toHaveCount(2)
	const portsBox = await ports.boundingBox()
	const valueBox = await values.boundingBox()
	const controlsBox = await controls.boundingBox()
	if (!portsBox || !valueBox || !controlsBox) throw new Error('Missing GUI Writer ports')
	expect(controlsBox.y).toBeGreaterThanOrEqual(valueBox.y + valueBox.height)
	await expect(rows.first().locator('[data-logic-demo-field]').nth(1)).toHaveCSS(
		'border-left-width',
		'0px',
	)
	await expectJoinedPortFields(controls)
	await expectJoinedPortFields(rows.first())
	const bottomCorners = await rows.nth(1).evaluate((row) => {
		const first = row.firstElementChild?.firstElementChild
		const last = row.lastElementChild?.lastElementChild
		if (!first || !last) throw new Error('Missing bottom corners')
		return [
			Number.parseFloat(getComputedStyle(first).borderBottomLeftRadius),
			Number.parseFloat(getComputedStyle(last).borderBottomRightRadius),
		]
	})
	for (const corner of bottomCorners) expect(corner).toBeGreaterThan(0)
	for (const row of await rows.all()) {
		const fields = await row.locator(':scope > *').all()
		const boxes = await Promise.all(fields.map((field) => field.boundingBox()))
		const first = boxes[0]
		if (!first) throw new Error('Missing value port')
		for (const box of boxes) {
			if (!box) throw new Error('Missing value port')
			expect(box.y).toBeCloseTo(first.y, 0)
			expect(box.x).toBeGreaterThanOrEqual(portsBox.x - 1)
			expect(box.x + box.width).toBeLessThanOrEqual(portsBox.x + portsBox.width + 1)
		}
	}
	const firstRow = await rows.nth(0).locator(':scope > *').all()
	const secondRow = await rows.nth(1).locator(':scope > *').all()
	for (let index = 0; index < firstRow.length; index++) {
		const top = firstRow[index]
		const bottom = secondRow[index]
		if (!top || !bottom) throw new Error('Missing value field')
		const topBox = await top.boundingBox()
		const bottomBox = await bottom.boundingBox()
		if (!topBox || !bottomBox) throw new Error('Missing value field bounds')
		expect(bottomBox.x).toBeCloseTo(topBox.x, 0)
		expect(bottomBox.width).toBeCloseTo(topBox.width, 0)
		expect(bottomBox.y).toBeCloseTo(topBox.y + topBox.height, 0)
		const border = await top.evaluate((element) =>
			Math.max(
				...Array.from(element.children, (part) =>
					Number.parseFloat(getComputedStyle(part).borderBottomWidth),
				),
			),
		)
		const nextBorder = await bottom.evaluate((element) =>
			Math.max(
				...Array.from(element.children, (part) =>
					Number.parseFloat(getComputedStyle(part).borderTopWidth),
				),
			),
		)
		expect(border + nextBorder).toBeCloseTo(1, 0)
	}
	const names = await values.locator('label').allTextContents()
	expect(names).toEqual(['V1', 'V2', 'V3', 'V4'])
	expect(await controls.locator('label').allTextContents()).toEqual(['D', 'C'])
	await expect(values.locator('label').first()).toHaveCSS('width', '40px')
	await expect(values.getByLabel('V1')).toHaveCSS('width', '96px')
	await expect(controls.getByLabel('D')).toHaveCSS('width', '48px')
})

test('GUI Writer keeps value ports joined in two columns on a narrow screen', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 900 })
	await openIsolatedLogicDemo(page, 'gui-input')
	const demo = page.getByTestId('gui-input')
	const v1 = demo.getByLabel('V1', { exact: true })
	const v2 = demo.getByLabel('V2', { exact: true })
	const v4 = demo.getByLabel('V4', { exact: true })
	const first = await v1.boundingBox()
	const second = await v2.boundingBox()
	const last = await v4.boundingBox()
	if (!first || !second || !last) throw new Error('Missing value ports')
	expect(second.y).toBeCloseTo(first.y, 0)
	expect(last.y).toBeGreaterThan(second.y)
	expect(last.x + last.width).toBeLessThanOrEqual(360)
	await expect(fieldLabel(v2.locator('..'))).toHaveCSS('border-left-width', '0px')
	await v2.fill('42')
	await demo.getByLabel('D', { exact: true }).fill('1')
	await page.clock.runFor(250)
	await expect(demo.getByTestId('gui-writer-preview')).toContainText(' / 42 / ')
})

test('GUI Writer preserves space and rewrites an active line after clear', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'gui-input')
	const demo = page.getByTestId('gui-input')
	const preview = demo.getByTestId('gui-writer-preview')
	await expect(preview).toBeHidden()
	await demo.getByLabel('V1', { exact: true }).fill('42')
	await demo.getByLabel('V2', { exact: true }).fill('2')
	await demo.getByLabel('V3', { exact: true }).fill('3')
	await demo.getByLabel('V4', { exact: true }).fill('4')
	await demo.getByLabel('D', { exact: true }).fill('1')
	await page.clock.runFor(250)
	await expect(preview).toBeVisible()
	await expect(preview).toHaveText('The quick brown fox: 42 / 2 / 3 / 4')
	await demo.getByLabel('C', { exact: true }).fill('1')
	await page.clock.runFor(500)
	await expect(preview).toBeVisible()
	await demo.getByLabel('D', { exact: true }).fill('0')
	await demo.getByLabel('C', { exact: true }).fill('0')
	await page.clock.runFor(250)
	await demo.getByLabel('C', { exact: true }).fill('1')
	await page.clock.runFor(250)
	await expect(preview).toBeVisible()
	const size = await preview.evaluate((element) => element.getBoundingClientRect().height)
	await page.clock.runFor(250)
	await expect(preview).toBeHidden()
	expect(await preview.evaluate((element) => element.getBoundingClientRect().height)).toBe(size)
})
