import { expect } from '@playwright/test'

import { test } from '../support/browser'
import { openSingleDemo } from '../support/logic-demo'

test('digitizer uses integer input and updates its output', async ({ page }) => {
	await openSingleDemo(page, 'digitizer')
	const input = page.getByLabel('Input', { exact: true })
	const output = page
		.getByText('Output', { exact: true })
		.locator('xpath=following-sibling::span')
	await expect(input).toHaveAttribute('step', '1')
	await input.fill('1.6')
	await expect(input).toHaveValue('2')
	await expect(output).toHaveText('1')
	await input.press('PageDown')
	await expect(input).toHaveValue('-8')
	await expect(output).toHaveText('0')
	await page.getByLabel('Invert').check()
	await expect(output).toHaveText('1')
})

test('digitizer keeps the checkbox and its label together on narrow screens', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 900 })
	await openSingleDemo(page, 'digitizer')
	const checkbox = page.getByLabel('Invert')
	const label = checkbox.locator('..')
	const input = await checkbox.boundingBox()
	const text = await label.locator('span').boundingBox()
	if (!input || !text) throw new Error('Missing invert control')
	expect(input.y).toBeLessThan(text.y + text.height)
	expect(input.y + input.height).toBeGreaterThan(text.y)
	expect(text.x + text.width).toBeLessThanOrEqual(320)
	await checkbox.check()
	await expect(checkbox).toBeChecked()
})
