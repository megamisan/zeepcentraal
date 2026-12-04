import { expect } from '@playwright/test'

import { test } from '../support/browser'
import { openGraphicFixture } from '../support/graphic-2d'

test.setTimeout(120_000)

test('reuses integer input with bounds, fast steps and external updates', async ({ page }) => {
	await openGraphicFixture(page)
	const input = page.getByLabel('Integer')
	const value = page.getByTestId('integer-value')
	await expect(input).toHaveAttribute('type', 'number')
	await expect(input).toHaveAttribute('step', '1')
	await expect(input).toHaveAttribute('min', '-10')
	await expect(input).toHaveAttribute('max', '20')
	await expect(input).toHaveAttribute(
		'title',
		'Ctrl+Up/Down: 2; Page Up/Down: 5; Ctrl+Page Up/Down: 25.',
	)
	await input.fill('-1.6')
	await expect(input).toHaveValue('-2')
	await expect(value).toHaveText('-2')
	await input.press('PageUp')
	await expect(value).toHaveText('3')
	await input.fill('19')
	await input.press('PageUp')
	await expect(input).toHaveValue('20')
	await expect(value).toHaveText('20')
	await input.fill('-50')
	await expect(input).toHaveValue('-10')
	await expect(value).toHaveText('-10')
	await input.fill('')
	await input.blur()
	await expect(input).toHaveValue('-10')
	await page.getByTestId('set-integer').click()
	await expect(input).toHaveValue('-7')
	await input.press('ArrowUp')
	await expect(value).toHaveText('-6')
	await input.evaluate((element: HTMLInputElement) => {
		element.readOnly = true
	})
	await input.press('PageUp')
	await expect(value).toHaveText('-6')
	await input.press('Control+ArrowUp')
	await input.press('Control+PageDown')
	await expect(value).toHaveText('-6')
})

test('integer input supports default and explicit control-modified steps', async ({ page }) => {
	await openGraphicFixture(page)
	const input = page.getByTestId('integer-default-steps')
	await expect(input).toHaveAttribute(
		'title',
		'Ctrl+Up/Down: 5; Page Up/Down: 10; Ctrl+Page Up/Down: 100.',
	)
	await input.press('Control+ArrowUp')
	await expect(input).toHaveValue('5')
	await input.press('Control+ArrowDown')
	await expect(input).toHaveValue('0')
	await input.press('Control+PageUp')
	await expect(input).toHaveValue('100')
	await input.press('Control+PageDown')
	await expect(input).toHaveValue('0')
	await input.press('PageUp')
	await expect(input).toHaveValue('10')
	await input.press('ArrowDown')
	await expect(input).toHaveValue('9')

	const scaled = page.getByTestId('integer-scaled-steps')
	await scaled.press('Control+ArrowUp')
	await expect(scaled).toHaveValue('10')
	await scaled.press('Control+PageUp')
	await expect(scaled).toHaveValue('10010')

	const stepped = page.getByTestId('integer-stepped')
	await expect(stepped).toHaveAttribute('step', '10')
	await expect(stepped).toHaveAttribute(
		'title',
		'Ctrl+Up/Down: 50; Page Up/Down: 100; Ctrl+Page Up/Down: 10000.',
	)
	await stepped.press('ArrowUp')
	await expect(stepped).toHaveValue('10')
	await stepped.press('Control+ArrowUp')
	await expect(stepped).toHaveValue('60')
	await stepped.press('Control+ArrowDown')
	await expect(stepped).toHaveValue('10')

	const custom = page.getByTestId('integer-custom-steps')
	await expect(custom).toHaveAttribute(
		'title',
		'Ctrl+Up/Down: 7; Page Up/Down: 100; Ctrl+Page Up/Down: 250.',
	)
	await custom.press('Control+ArrowUp')
	await expect(custom).toHaveValue('7')
	await custom.press('Control+PageDown')
	await expect(custom).toHaveValue('-243')

	const bounded = page.getByTestId('integer-input')
	const value = page.getByTestId('integer-value')
	await bounded.press('Control+ArrowUp')
	await expect(value).toHaveText('2')
	await bounded.press('Control+ArrowDown')
	await expect(value).toHaveText('0')
	await bounded.press('Control+PageUp')
	await expect(value).toHaveText('20')
	await bounded.press('Control+PageDown')
	await expect(value).toHaveText('-5')
	await bounded.press('Control+PageDown')
	await expect(value).toHaveText('-10')
})
