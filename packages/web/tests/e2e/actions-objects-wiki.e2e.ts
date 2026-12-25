import { expect, type Locator } from '@playwright/test'

import { test, waitForNuxtHydration } from '../support/browser'
import { expectJoinedPortFields } from '../support/logic-demo'

for (const [path, names] of [
	['objects', ['mover-inputs', 'mover-outputs', 'rotator-inputs', 'rotator-outputs']],
	['actions', ['force-config', 'force-trigger', 'force-axes']],
] as const) {
	test(`${path} fields remain joined after hydration`, async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 })
		await page.goto(`/wiki/level-editor/v18-logic/${path}`)
		await waitForNuxtHydration(page)
		for (const name of names) await expectJoinedPortFields(page.getByTestId(name))
	})
}

for (const [path, name, viewBox, masked] of [
	['actions', 'ForceGiver: XZ plane view', '0 0 300 300', true],
	['objects', 'Dynamic Mover: Mover animation setup and illustration', '0 0 600 300', false],
] as const) {
	test(`${path} graph has its desktop size in server HTML`, async ({ page, request }) => {
		const response = await request.get(`/wiki/level-editor/v18-logic/${path}`)
		expect(response.ok()).toBe(true)
		const html = await response.text()
		if (masked) {
			expect(html).toContain('This screen is too small to interact with this demo')
			expect(html).toContain('inert')
		}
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
	})
}

test('force graph hydrates masked and becomes interactive on resize', async ({ page }) => {
	await page.setViewportSize({ width: 412, height: 800 })
	await page.goto('/wiki/level-editor/v18-logic/actions')
	await waitForNuxtHydration(page)
	const graph = page.locator('[aria-label="ForceGiver: XZ plane view"]')
	await expect(graph.locator('xpath=ancestor::*[@inert]')).toHaveCount(1)
	await page.setViewportSize({ width: 1440, height: 800 })
	await expect(page.getByRole('group', { name: 'ForceGiver: XZ plane view' })).toBeVisible()
})

test('force mask message remains visible under sticky page banners', async ({ page }) => {
	await page.setViewportSize({ width: 412, height: 700 })
	await page.goto('/wiki/level-editor/v18-logic/actions')
	await waitForNuxtHydration(page)
	const frame = page.getByTestId('force-demo')
	await frame.scrollIntoViewIfNeeded()
	const message = frame.getByText('This screen is too small to interact with this demo.', {
		exact: false,
	})
	await expect
		.poll(() =>
			message.evaluate((element) => {
				const box = element.getBoundingClientRect()
				const x = box.left + box.width / 2
				const y = box.top + box.height / 2
				return (
					x >= 0 &&
					x < window.innerWidth &&
					y >= 0 &&
					y < window.innerHeight &&
					document.elementFromPoint(x, y) === element
				)
			}),
		)
		.toBe(true)
})

test('force giver reset matches the Simple Telemetry reset style', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	async function buttonStyle(button: Locator): Promise<string[]> {
		await page.mouse.move(0, 0)
		await expect(button).toHaveClass(/hover:bg-gray-800/)
		return button.evaluate((element) => {
			const style = getComputedStyle(element)
			return [
				style.padding,
				style.borderWidth,
				style.borderColor,
				style.borderRadius,
				style.backgroundColor,
			]
		})
	}

	await page.goto('/wiki/level-editor/v18-logic/signal-generators')
	await waitForNuxtHydration(page)
	const reference = await buttonStyle(page.getByRole('button', { name: 'Reset', exact: true }))
	await page.goto('/wiki/level-editor/v18-logic/actions')
	await waitForNuxtHydration(page)
	const force = page.getByTestId('force-demo')
	expect(await buttonStyle(force.getByRole('button', { name: 'Reset vehicle' }))).toEqual(
		reference,
	)
})
