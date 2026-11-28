import { expect } from '@playwright/test'

import { test } from '../support/browser'
import { openSingleDemo } from '../support/logic-demo'

test('ticker formats the current tick using the browser locale', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'languages', { value: ['en-US'] })
	})
	await page.clock.install()
	await openSingleDemo(page, 'ticker')
	const ticker = page
		.getByText('Current tick', { exact: true })
		.locator('..')
		.locator('div')
		.last()
	await expect(ticker).toHaveText('0')
	await page.clock.runFor(499_500)
	await expect(ticker).toHaveText('999')
	await page.clock.runFor(500)
	await expect(ticker).toHaveText('1,000')
})
