import { expect } from '@playwright/test'

import { test } from '../support/browser'
import { fieldControl, fieldLabel, openSingleDemo } from '../support/logic-demo'

test('GUI Writer format fields form an aligned compact block', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openSingleDemo(page, 'gui-format')
	const demo = page.getByTestId('gui-writer-format-demo')
	const select = demo.getByLabel('Format', { exact: true })
	await select.selectOption('raw')
	const formatLabel = demo.locator('label').filter({ hasText: 'Format' })
	const valueLabel = demo.locator('label').filter({ hasText: 'V1' })
	const resultLabel = demo.getByText('Result', { exact: true })
	const input = demo.getByLabel('V1', { exact: true })
	const result = demo.getByLabel('Formatted result')
	const ports = demo.getByTestId('gui-writer-format-ports')
	const inputRow = demo.getByTestId('gui-writer-format-inputs')
	const resultGroup = demo.getByTestId('gui-writer-format-result')
	const inputRowBox = await inputRow.boundingBox()
	const resultGroupBox = await resultGroup.boundingBox()
	const boxes = await Promise.all(
		[formatLabel, select, valueLabel, input, resultLabel, result].map((field) =>
			field.boundingBox(),
		),
	)
	const [formatBox, selectBox, valueBox, inputBox, resultLabelBox, resultBox] = boxes
	if (
		!inputRowBox ||
		!resultGroupBox ||
		!formatBox ||
		!selectBox ||
		!valueBox ||
		!inputBox ||
		!resultLabelBox ||
		!resultBox
	) {
		throw new Error('Missing format fields')
	}
	await expect(ports).toHaveCSS('display', 'flex')
	await expect(inputRow).toHaveCSS('display', 'flex')
	await expect(resultGroup).toHaveCSS('display', 'flex')
	expect(formatBox.width).toBeCloseTo(resultLabelBox.width, 0)
	expect(inputBox.width).toBeCloseTo(selectBox.width, 0)
	expect(inputBox.y).toBeCloseTo(selectBox.y, 0)
	expect(resultBox.width).toBeCloseTo(selectBox.width, 0)
	expect(resultGroupBox.x).toBeCloseTo(inputRowBox.x, 0)
	expect(resultGroupBox.y).toBeCloseTo(inputRowBox.y + inputRowBox.height, 0)
	expect(resultLabelBox.x).toBeCloseTo(formatBox.x, 0)
	expect(resultBox.x + resultBox.width).toBeCloseTo(selectBox.x + selectBox.width, 0)
	await expect(ports.getByTestId('gui-writer-format-placeholder')).toHaveCount(0)
	expect(formatBox.height).toBeCloseTo(selectBox.height, 0)
	expect(valueBox.height).toBeCloseTo(inputBox.height, 0)
	expect(resultLabelBox.height).toBeCloseTo(resultBox.height, 0)
	const formatField = formatLabel.locator('..')
	const valueField = valueLabel.locator('..')
	const resultField = resultLabel.locator('..')
	await expect
		.poll(async () => [
			await fieldControl(formatField).evaluate((el) => getComputedStyle(el).borderRightWidth),
			await fieldLabel(valueField).evaluate((el) => getComputedStyle(el).borderLeftWidth),
			await fieldControl(formatField).evaluate(
				(el) => getComputedStyle(el).borderBottomWidth,
			),
			await fieldControl(resultField).evaluate((el) => getComputedStyle(el).borderTopWidth),
		])
		.toEqual(['1px', '0px', '1px', '0px'])
	await expect(demo.getByTestId('gui-writer-format-note')).toHaveText('')
	await select.selectOption('time')
	const note = demo.getByTestId('gui-writer-format-note')
	const noteBox = await note.boundingBox()
	const timeResultBox = await result.boundingBox()
	if (!noteBox || !timeResultBox) throw new Error('Missing time note')
	expect(noteBox.x).toBeGreaterThan(timeResultBox.x + timeResultBox.width)
	await expect(note).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
	for (const side of ['top', 'right', 'bottom', 'left']) {
		await expect(note).toHaveCSS(`border-${side}-width`, '0px')
	}
})

test('GUI Writer wraps whole fields on narrow screens', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 900 })
	await openSingleDemo(page, 'gui-format')
	const demo = page.getByTestId('gui-writer-format-demo')
	const format = demo.getByLabel('Format', { exact: true })
	const value = demo.getByLabel('V1', { exact: true })
	const formatBox = await format.boundingBox()
	const valueBox = await value.boundingBox()
	if (!formatBox || !valueBox) throw new Error('Missing format fields')
	expect(valueBox.y).toBeGreaterThan(formatBox.y)
	expect(valueBox.x + valueBox.width).toBeLessThanOrEqual(320)
	const valueField = value.locator('..')
	await expect(fieldLabel(valueField)).toHaveCSS('border-left-width', '1px')
	await expect(fieldLabel(valueField)).toHaveCSS('border-top-width', '0px')
	await expect(fieldControl(valueField)).toHaveCSS('border-top-width', '0px')
	await format.selectOption('hex')
	await expect(value).toHaveValue('42')
	await format.selectOption('raw')
	await value.fill('9007199254740991')
	const result = demo.getByLabel('Formatted result')
	await expect(result).toHaveText('9007199254740991')
	await expect(result).toHaveCSS('overflow-x', 'auto')
})

test('GUI Writer Unicode warning fits without changing the result height', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openSingleDemo(page, 'gui-format')
	const demo = page.getByTestId('gui-writer-format-demo')
	const select = demo.getByLabel('Format', { exact: true })
	const input = demo.getByLabel('V1', { exact: true })
	const result = demo.getByLabel('Formatted result')
	const note = demo.getByTestId('gui-writer-format-note')
	const resultBox = await result.boundingBox()
	if (!resultBox) throw new Error('Missing result field')
	await select.selectOption('unicode')
	await input.fill('1114112')
	await expect(note).toHaveText('This signal is not a valid Unicode scalar value.')
	await expect(result).toHaveText('')
	const visibleResultBox = await result.boundingBox()
	if (!visibleResultBox) throw new Error('Missing result field')
	expect(visibleResultBox.height).toBeCloseTo(resultBox.height, 0)
	expect(
		await note.locator('span').evaluate((element) => {
			const range = document.createRange()
			range.selectNodeContents(element)
			return range.getClientRects().length
		}),
	).toBe(1)
})

test('GUI Writer updates the placeholder for the selected format', async ({ page }) => {
	await openSingleDemo(page, 'gui-format')
	const demo = page.getByTestId('gui-writer-format-demo')
	const format = demo.getByLabel('Format', { exact: true })
	await format.selectOption('rgba')
	await expect(page.getByText('[value1:rgba]', { exact: true })).toBeVisible()
	await expect(demo.getByTestId('gui-writer-format-placeholder')).toHaveText('[value1:rgba]')
	await format.selectOption('div10000')
	await expect(demo.getByTestId('gui-writer-format-placeholder')).toHaveText('[value1:div10000]')
	await expect(demo.getByTestId('gui-writer-format-note')).toHaveText('')
})

test('GUI Writer updates the color preview', async ({ page }) => {
	await openSingleDemo(page, 'gui-format')
	const demo = page.getByTestId('gui-writer-format-demo')
	const format = demo.getByLabel('Format', { exact: true })
	await format.selectOption('rgba')
	await expect(demo.getByLabel('Formatted result')).toHaveText('FF804080')
	const color = demo.getByLabel('Formatted result').getByRole('img', { name: 'Color preview' })
	await expect(color).toBeVisible()
	expect(await color.evaluate((element) => getComputedStyle(element).backgroundColor)).toContain(
		'255, 128, 64',
	)
	await demo.getByLabel('V1', { exact: true }).fill('255')
	await expect(demo.getByLabel('Formatted result')).toHaveText('000000FF')
	for (const example of ['hexrgb', 'rgb', 'rgba', 'hsv', 'hsva']) {
		await format.selectOption(example)
		await expect(color).toBeVisible()
	}
})

test('GUI Writer clamps negative time values', async ({ page }) => {
	await openSingleDemo(page, 'gui-format')
	const demo = page.getByTestId('gui-writer-format-demo')
	const format = demo.getByLabel('Format', { exact: true })
	await format.selectOption('rgba')
	await demo.getByLabel('V1', { exact: true }).fill('255')
	await format.selectOption('time')
	const note = demo.getByTestId('gui-writer-format-note')
	await expect(demo.getByRole('img', { name: 'Color preview' })).toHaveCount(0)
	await expect(demo.getByLabel('Formatted result')).toHaveText('00:09.900')
	await expect(note).toHaveText('Negative values are displayed as zero.')
	await demo.getByLabel('V1', { exact: true }).fill('-900')
	await expect(demo.getByLabel('Formatted result')).toHaveText('00:00.000')
})

test('GUI Writer clears the Unicode warning when the input becomes valid', async ({ page }) => {
	await openSingleDemo(page, 'gui-format')
	const demo = page.getByTestId('gui-writer-format-demo')
	const format = demo.getByLabel('Format', { exact: true })
	const note = demo.getByTestId('gui-writer-format-note')
	await format.selectOption('unicode')
	await expect(note).toHaveText('')
	await demo.getByLabel('V1', { exact: true }).fill('1114112')
	await expect(note).toHaveText('This signal is not a valid Unicode scalar value.')
	await demo.getByLabel('V1', { exact: true }).fill('65')
	await expect(note).toHaveText('')
})
