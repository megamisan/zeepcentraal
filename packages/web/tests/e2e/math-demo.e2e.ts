import { expect } from '@playwright/test'

import { test } from '../support/browser'
import { fieldControl, fieldLabel, openSingleDemo, resizeLogicFrame } from '../support/logic-demo'

test('math controls have matching heights and fit a narrow screen', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 900 })
	await openSingleDemo(page, 'math')
	const demo = page.locator('#fixture')
	const input = demo.getByLabel('A', { exact: true })
	const select = demo.getByLabel('Operation')
	const label = demo.locator(`label[for="${await input.getAttribute('id')}"]`)
	const boxes = await Promise.all([input, label, select].map((element) => element.boundingBox()))
	const [inputBox, labelBox, selectBox] = boxes
	if (!inputBox || !labelBox || !selectBox) throw new Error('Missing Math fields')
	expect(inputBox.height).toBeCloseTo(labelBox.height, 0)
	expect(inputBox.height).toBeCloseTo(selectBox.height, 0)
	expect(selectBox.x + selectBox.width).toBeLessThanOrEqual(320)
})

test('math operands stay joined when scaled labels require a narrow column', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openSingleDemo(page, 'math')
	const demo = page.locator('#fixture')
	const a = demo.getByLabel('A', { exact: true }).locator('..')
	const b = demo.getByLabel('B', { exact: true }).locator('..')
	await expect(fieldLabel(b)).toHaveCSS('border-left-width', '0px')
	await expect(fieldControl(a)).toHaveCSS('border-right-width', '1px')
	await expect(fieldControl(a)).toHaveCSS('border-top-right-radius', '0px')
	await expect(fieldControl(b)).toHaveCSS('border-top-right-radius', '8px')
	await page.setViewportSize({ width: 280, height: 900 })
	await expect(fieldLabel(b)).toHaveCSS('border-left-width', '0px')
	await demo.getByLabel('Operation').selectOption('20')
	const scaled = demo.getByLabel('A ÷10k').locator('..')
	await expect(fieldControl(scaled)).toHaveCSS('border-top-right-radius', '8px')
	await expect(fieldLabel(b)).toHaveCSS('border-top-width', '0px')
	await expect(fieldControl(b)).toHaveCSS('border-top-width', '0px')
	await expect(fieldLabel(b)).toHaveCSS('border-top-left-radius', '0px')
})

test('scaled math operands stack below the sm breakpoint with equal labels', async ({ page }) => {
	await openSingleDemo(page, 'math')
	const demo = page.getByTestId('math')
	await demo.getByLabel('Operation').selectOption('20')
	const a = demo.getByLabel('A ÷10k').locator('..')
	const b = demo.getByLabel('B', { exact: true }).locator('..')
	for (const width of [384, 383]) {
		await resizeLogicFrame(page, width)
		const [aBox, bBox, aLabel, bLabel] = await Promise.all([
			a.boundingBox(),
			b.boundingBox(),
			a.locator('label').boundingBox(),
			b.locator('label').boundingBox(),
		])
		if (!aBox || !bBox || !aLabel || !bLabel) throw new Error('Missing scaled operands')
		if (width === 384) {
			expect(bBox.y).toBeCloseTo(aBox.y, 0)
			expect(bBox.x).toBeCloseTo(aBox.x + aBox.width, 0)
		} else {
			expect(aLabel.width).toBe(bLabel.width)
			expect(bBox.y).toBeCloseTo(aBox.y + aBox.height, 0)
			expect(bBox.x).toBeCloseTo(aBox.x, 0)
		}
	}
})

test('math demo uses integer inputs for both operands', async ({ page }) => {
	await openSingleDemo(page, 'math')
	const demo = page.locator('#fixture')
	for (const input of [demo.locator('input').first(), demo.locator('input').nth(1)]) {
		await expect(input).toHaveAttribute('step', '1')
		await expect(input).toHaveAttribute('inputmode', 'numeric')
		await input.fill('1.6')
		await expect(input).toHaveValue('2')
		await input.press('PageUp')
		await expect(input).toHaveValue('12')
		await input.press('PageDown')
		await expect(input).toHaveValue('2')
		await input.fill('')
		await input.blur()
		await expect(input).toHaveValue('2')
	}
})

test('math demo updates its graph and sets operand A when selecting a point', async ({ page }) => {
	await openSingleDemo(page, 'math')
	const demo = page.locator('#fixture')
	await demo.locator('select').selectOption('20')
	const svg = demo.locator('svg')
	const current = svg.locator('g.text-primary')
	const hover = svg.locator('g.text-white')
	await expect(current.locator('text')).toHaveCount(2)
	await demo.locator('input').first().fill('12345')
	await expect(current.locator('text').first()).not.toHaveText('0')
	await svg.scrollIntoViewIfNeeded()
	const box = await svg.boundingBox()
	if (!box) throw new Error('Missing math graphic')
	await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5)
	await expect(hover.locator('text')).toHaveCount(2)
	const hoveredX = await hover.locator('text').first().textContent()
	if (!hoveredX) throw new Error('Missing hovered x value')
	await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.5)
	await expect
		.poll(async () => Number(await demo.locator('input').first().inputValue()))
		.toBe(Number(hoveredX.replaceAll(',', '').trim()))
})
