import { expect } from '@playwright/test'

import { test, waitForNuxtHydration } from '../support/browser'

const indexUrl = '/wiki/level-editor/v18-logic'

test('ordered wiki cards and navigation follow the current folder', async ({ page }) => {
	await page.goto(indexUrl)
	const categories = page.locator('#browse-categories').locator('xpath=following-sibling::*[1]')
	await expect(categories.locator('h2')).toHaveText([
		'Signal generators',
		'Utilities',
		'Math operators',
		'Logic operators',
		'Signal manipulators',
		'State holders',
		'Actions',
		'Objects',
	])
	await expect(page.getByRole('navigation', { name: 'Page navigation' })).toHaveCount(0)
	await categories.getByRole('link', { name: /Signal generators/ }).click()
	const navigation = page.getByRole('navigation', { name: 'Page navigation' })
	await expect(navigation.getByRole('link')).toHaveCount(1)
	await expect(navigation.getByRole('link', { name: /Next.*Utilities/ })).toBeVisible()
	await navigation.getByRole('link', { name: /Next.*Utilities/ }).click()
	await expect(
		navigation.getByRole('link', { name: /Previous.*Signal generators/ }),
	).toBeVisible()
	await expect(navigation.getByRole('link', { name: /Next.*Math operators/ })).toBeVisible()
	await page.goto('/wiki/level-editor/useful-numbers')
	await expect(page.getByRole('navigation', { name: 'Page navigation' })).toHaveCount(0)
	await page.goto('/wiki/level-editor/v18-logic/objects')
	await expect(navigation.getByRole('link')).toHaveCount(1)
	await expect(navigation.getByRole('link', { name: /Previous.*Actions/ })).toBeVisible()
})
