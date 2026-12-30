import { expect, test } from '@playwright/test'

test('serves the wiki without the rest of the application', async ({ request }) => {
	const root = await request.get('/', { maxRedirects: 0 })
	expect(root.status()).toBe(302)
	expect(root.headers().location).toBe('/wiki')
	const wiki = await request.get('/wiki')
	expect(wiki.status()).toBe(200)
	expect(wiki.headers()['x-robots-tag']).toBe('noindex, nofollow')
	expect((await request.get('/__nuxt_content/developer/sql_dump.txt')).status()).toBe(404)
	expect((await request.get('/wiki/does-not-exist')).status()).toBe(404)
	expect((await request.get('/levels')).status()).toBe(404)
	expect((await request.get('/api/session')).status()).toBe(404)
	const download = await request.get('/api/downloads/modkist/stable/msi', { maxRedirects: 0 })
	expect(download.status()).toBe(302)
	expect(download.headers().location).toBe('https://github.com/Thundernerd/ModkistMKII/releases')
})

test('hydrates an interactive wiki demonstration', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto('/wiki/level-editor/v18-logic')
	const graph = page.getByRole('group', {
		name: 'Interactive illustration of coordinate systems',
	})
	const vehicle = graph.locator('path[fill="purple"]').first().locator('..')
	await page.waitForFunction(() => {
		const root = document.querySelector('#__nuxt') as Element & {
			__vue_app__?: { config: { globalProperties: { $nuxt?: { isHydrating: boolean } } } }
		}
		return root?.__vue_app__?.config.globalProperties.$nuxt?.isHydrating === false
	})
	await graph.getByRole('group', { name: /Vehicle position/ }).focus()
	await page.keyboard.press('ArrowRight')
	await expect(vehicle).toHaveAttribute('transform', 'translate(215 90) rotate(0)')
})

test('shows wiki navigation in the collapsible sidebar', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto('/wiki/level-editor/v18-logic')
	const sidebar = page.getByTestId('app-sidebar')
	await expect(sidebar.getByRole('link', { name: 'Wiki', exact: true })).toBeVisible()
	await expect(sidebar.getByRole('link')).toHaveCount(2)
	await expect(sidebar.getByRole('link').first()).toHaveAttribute('href', '/wiki')
	await expect(sidebar.getByRole('link').last()).toHaveAttribute('href', '/wiki')
	await sidebar.getByRole('button', { name: 'Collapse sidebar' }).click()
	await expect(sidebar.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
	await sidebar.getByRole('button', { name: 'Expand sidebar' }).click()
	await sidebar.getByRole('link', { name: 'Wiki', exact: true }).click()
	await expect(page).toHaveURL(/\/wiki$/)
})

test('provides wiki navigation on mobile', async ({ page }) => {
	await page.setViewportSize({ width: 393, height: 850 })
	await page.goto('/wiki/level-editor/v18-logic')
	await page.getByRole('button', { name: 'Open menu' }).click()
	const navigation = page.getByRole('navigation', { name: 'Wiki' })
	await expect(navigation.getByRole('link')).toHaveCount(1)
	await navigation.getByRole('link', { name: 'Wiki', exact: true }).click()
	await expect(page).toHaveURL(/\/wiki$/)
	await expect(page.getByRole('heading', { name: 'Zeepkist Wiki' })).toBeVisible()
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
		),
	).toBe(true)
})
