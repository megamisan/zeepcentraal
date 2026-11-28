import { fileURLToPath } from 'node:url'

import { expect, type Page } from '@playwright/test'

import { getBuildAssetsDir } from '../../config/buildAssets'
import { test } from '../support/browser'

async function openFixture(page: Page) {
	const entry = fileURLToPath(
		new URL('../fixtures/vehicle-controls.ts', import.meta.url),
	).replaceAll('\\', '/')
	const script = `${getBuildAssetsDir(process.env.NUXT_BUILD_REVISION)}@fs/${entry.replace(/^\/+/, '')}`
	await page.route('**/__vehicle-controls-fixture', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main id="fixture"></main><script type="module" src="${script}"></script></body></html>`,
		}),
	)
	await page.goto('/__vehicle-controls-fixture')
	await expect(
		page.getByRole('group', { name: 'Vehicle position; use arrow keys to move' }),
	).toBeVisible()
}

test('shared vehicle controls connect SVG handles, state and keyboard', async ({ page }) => {
	await openFixture(page)
	const graph = page.getByRole('group', { name: 'Vehicle controls' })
	const vehicle = graph.getByTestId('vehicle')
	const move = graph.getByRole('group', { name: 'Vehicle position; use arrow keys to move' })
	const yaw = graph.getByRole('slider', { name: /^Y rotation;/ })
	const body = vehicle.locator(':scope > path').first()
	const rotation = vehicle.locator(':scope > path').last()

	await expect(vehicle.getByTestId('origin')).toHaveCount(1)
	await expect(vehicle.getByTestId('vehicle-overlay')).toHaveCount(1)
	await expect(vehicle).toHaveAttribute('transform', 'translate(150 100) rotate(0)')
	await move.focus()
	await expect(body).toHaveAttribute('stroke', 'white')
	await page.keyboard.press('ArrowRight')
	await expect(vehicle).toHaveAttribute('transform', 'translate(155 100) rotate(0)')

	await yaw.focus()
	await expect(rotation).toHaveAttribute('stroke', 'gray')
	await page.keyboard.press('Alt+ArrowUp')
	await expect(yaw).toHaveAttribute('aria-valuenow', '1')
	await expect(vehicle).toHaveAttribute('transform', 'translate(155 100) rotate(1)')
	await page.getByRole('button', { name: 'Set yaw to 359' }).click()
	await yaw.focus()
	await page.keyboard.press('ArrowRight')
	await expect(yaw).toHaveAttribute('aria-valuenow', '4')

	await move.hover()
	await expect(body).toHaveAttribute('stroke', 'pink')
	const box = await move.boundingBox()
	const graphBox = await graph.boundingBox()
	if (!box || !graphBox) throw new Error('Missing fixture graph or move handle')
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
	await page.mouse.down()
	await expect(body).toHaveAttribute('fill', 'pink')
	await page.mouse.move(graphBox.x + graphBox.width + 30, box.y + box.height / 2)
	await expect(vehicle).toHaveAttribute('transform', 'translate(300 100) rotate(4)')
	await page.mouse.up()
	await expect(body).toHaveAttribute('fill', 'purple')
})

test('rotation views render the supplied vehicle and the correct SVG guide', async ({ page }) => {
	await openFixture(page)
	const half = page.getByRole('group', { name: 'x rotation', exact: true })
	const full = page.getByRole('group', { name: 'z rotation', exact: true })
	for (const [view, color, length] of [
		[half, 'red', Math.PI * 25],
		[full, 'blue', Math.PI * 50],
	] as const) {
		await expect(view.locator('text')).toHaveAttribute('fill', color)
		await expect(view.getByTestId('rotation-origin')).toHaveCount(1)
		await expect(view.getByTestId('rotation-handle')).toHaveCount(1)
		const guide = view.locator('path[stroke-dasharray]')
		expect(
			await guide.evaluate((element) => (element as SVGPathElement).getTotalLength()),
		).toBeCloseTo(length, 1)
		await expect(view.locator('path[transform]')).toHaveAttribute('transform', 'rotate(30)')
	}
	const side = await half.locator('path[transform]').getAttribute('d')
	const front = await full.locator('path[transform]').getAttribute('d')
	expect(side).not.toBe(front)

	const marker = full.locator('circle[r="5"]')
	await page.getByRole('button', { name: 'hover', exact: true }).click()
	await expect(marker).toHaveAttribute('fill', 'white')
	await page.getByRole('button', { name: 'focus', exact: true }).click()
	await expect(marker).toHaveAttribute('stroke', 'orange')
	await page.getByRole('button', { name: 'grab', exact: true }).click()
	await expect(full.locator('path[transform]')).toHaveAttribute('fill', 'pink')
	await expect(marker).toHaveAttribute('fill', 'none')
})
