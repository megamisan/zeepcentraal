import { expect } from '@playwright/test'

import { test, waitForNuxtHydration } from '../support/browser'

test('wiki renders the signal generator demonstrations', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto('/wiki/level-editor/v18-logic/signal-generators')
	await waitForNuxtHydration(page)
	await expect(page.getByText('Object count', { exact: true })).toBeVisible()
	await expect(page.getByText('Current tick', { exact: true })).toBeVisible()
	await expect(page.getByText('Current date', { exact: true })).toBeVisible()
	await expect(page.getByRole('group', { name: 'Simple Telemetry: XZ plane view' })).toBeVisible()
	await expect(page.getByRole('group', { name: 'Distance Sensor: XZ plane view' })).toBeVisible()
})

test('wiki renders the coordinate systems illustration on the server', async ({ request }) => {
	const response = await request.get('/wiki/level-editor/v18-logic')
	expect(response.ok()).toBe(true)
	expect(await response.text()).toContain(
		'aria-label="Interactive illustration of coordinate systems"',
	)
})

test('wiki renders the digitizer demonstration on the server', async ({ request }) => {
	const digitizer = await request.get('/wiki/level-editor/v18-logic/logic-operators')
	expect(digitizer.ok()).toBe(true)
	const digitizerHtml = await digitizer.text()
	expect(digitizerHtml).toMatch(/<span[^>]*>Output<\/span>/)
	expect(digitizerHtml).toMatch(/<span[^>]*>Invert<\/span>/)
})

test('wiki renders the math demonstrations on the server', async ({ request }) => {
	const math = await request.get('/wiki/level-editor/v18-logic/math-operators')
	expect(math.ok()).toBe(true)
	expect(
		(await math.text()).match(/This demo shows the result of each operation\./g),
	).toHaveLength(2)
})

test('wiki renders and hydrates ticker and timer fields', async ({ page, request }) => {
	const url = '/wiki/level-editor/v18-logic/state-holders'
	const response = await request.get(url)
	expect(response.ok()).toBe(true)
	const html = await response.text()
	expect(html).toMatch(/<label[^>]*>Reset<\/label>/)
	expect(html).toMatch(/<span[^>]*>Current tick<\/span>/)
	await page.goto(url)
	await waitForNuxtHydration(page)
	const ticker = page
		.getByText('In this demo, each tick lasts 0.5 seconds. The input is read on each tick.', {
			exact: true,
		})
		.locator('xpath=../../..')
	const timer = page
		.getByText(
			'In this demo, each tick lasts 0.5 seconds. The Start input is read on each tick.',
			{ exact: true },
		)
		.locator('xpath=../../..')
	await ticker.getByLabel('Reset').fill('1')
	await timer.getByLabel('Initial').fill('4')
	await expect(ticker.getByLabel('Reset')).toHaveValue('1')
	await expect(timer.getByLabel('Initial')).toHaveValue('4')
})
