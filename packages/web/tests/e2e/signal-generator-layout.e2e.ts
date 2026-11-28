import { expect } from '@playwright/test'

import { test, waitForNuxtHydration } from '../support/browser'
import { openSingleDemo } from '../support/logic-demo'
import { swipe } from '../support/touch'

test('telemetry mask allows touch scrolling', async ({ page }, info) => {
	test.skip(info.project.name !== 'mobile', 'Requires Chromium touch input')
	await page.setViewportSize({ width: 393, height: 600 })
	await openSingleDemo(page, 'telemetry')
	await page.addStyleTag({ content: 'body { padding-bottom: 1500px; scroll-behavior: auto }' })
	const mask = page.getByTestId('telemetry').locator('.logic-screen-mask')
	await expect(mask).toBeVisible()
	const box = await mask.boundingBox()
	if (!box) throw new Error('Missing mask')
	const before = await page.evaluate(() => window.scrollY)
	await swipe(page, box.x + box.width / 2, box.y + box.height / 2, 0, -100)
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 20)
})

test('menu hint appears only on large viewports while masked', async ({ page }) => {
	await page.setViewportSize({ width: 1023, height: 800 })
	await openSingleDemo(page, 'telemetry')
	const frame = page.getByTestId('telemetry').locator('[data-logic-frame]')
	await frame.evaluate((element) => {
		element.style.width = '360px'
	})
	const hint = frame.getByText(
		'Collapsing the side menu may provide enough space to interact with this demo.',
	)
	await expect(hint).toBeHidden()
	await page.setViewportSize({ width: 1024, height: 800 })
	await expect(hint).toBeVisible()
	await frame.evaluate((element) => {
		element.style.width = '800px'
	})
	await expect(hint).toBeHidden()
})

for (const [path, name, viewBox, masked] of [
	['', 'Interactive illustration of coordinate systems', '0 0 400 200', false],
	['/signal-generators', 'Simple Telemetry: XZ plane view', undefined, true],
	['/signal-generators', 'Distance Sensor: XZ plane view', '0 0 400 300', false],
] as const) {
	test(`${name} renders on the server and hydrates with the correct screen state`, async ({
		page,
		request,
	}) => {
		const url = `/wiki/level-editor/v18-logic${path}`
		const response = await request.get(url)
		expect(response.ok()).toBe(true)
		const html = await response.text()
		if (masked) {
			expect(html).toContain('This screen is too small to interact with this demo')
			expect(html).toContain('inert')
		}
		if (viewBox) {
			const actual = await page.evaluate(
				({ html, name }) => {
					const doc = new DOMParser().parseFromString(html, 'text/html')
					return Array.from(doc.querySelectorAll('svg'))
						.find((svg) => svg.getAttribute('aria-label') === name)
						?.getAttribute('viewBox')
				},
				{ html, name },
			)
			expect(actual).toBe(viewBox)
		}
		await page.setViewportSize({ width: masked ? 412 : 1023, height: 800 })
		await page.goto(url)
		await waitForNuxtHydration(page)
		const graph = page.locator(`[aria-label="${name}"]`)
		await expect(graph.locator('xpath=ancestor::*[@inert]')).toHaveCount(masked ? 1 : 0)
		await page.setViewportSize({ width: 1440, height: 800 })
		await expect(page.getByRole('group', { name })).toBeVisible()
	})
}
