import { expect } from '@playwright/test'

import { test, waitForNuxtHydration } from '../support/browser'
import { openSingleDemo, resizeLogicFrame } from '../support/logic-demo'
import { swipe } from '../support/touch'

const base = '/wiki/level-editor/v18-logic'

for (const [path, name, demo] of [
	['signal-generators', 'Simple Telemetry: XZ plane view', 'telemetry'],
	['signal-generators', 'Distance Sensor: XZ plane view', 'distance'],
] as const) {
	test(`${name} allows scrolling beside the graph and dragging its handles`, async ({
		page,
	}, info) => {
		test.skip(info.project.name !== 'mobile', 'Requires Chromium touch input')
		await page.setViewportSize({ width: 1440, height: 800 })
		await page.goto(`${base}/${path}`)
		await waitForNuxtHydration(page)
		await page.addStyleTag({
			content: 'html { scroll-behavior: auto !important; overflow-anchor: none; }',
		})
		const graph = page.getByRole('group', { name })
		await graph.evaluate((element) =>
			element.scrollIntoView({ block: 'center', behavior: 'instant' }),
		)
		const bounds = await graph.boundingBox()
		const parent = await graph.locator('..').boundingBox()
		if (!bounds || !parent) throw new Error('Missing graph bounds')
		expect(bounds.x - parent.x).toBeGreaterThan(10)
		const before = await page.evaluate(() => window.scrollY)
		await swipe(page, parent.x + 5, bounds.y + bounds.height / 2, 0, -100)
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 20)

		await openSingleDemo(page, demo)
		const handle = graph.getByRole('group', { name: /Vehicle position/ })
		await handle.hover()
		const handleBox = await handle.boundingBox()
		if (!handleBox) throw new Error('Missing vehicle handle')
		const transform = await handle.getAttribute('transform')
		const dragScroll = await page.evaluate(() => window.scrollY)
		await handle.evaluate((element) => {
			element.addEventListener('pointercancel', () =>
				element.setAttribute('data-cancelled', ''),
			)
		})
		await swipe(
			page,
			handleBox.x + handleBox.width / 2,
			handleBox.y + handleBox.height / 2,
			35,
			-35,
		)
		await expect(handle).not.toHaveAttribute('transform', transform ?? '')
		await expect(handle).not.toHaveAttribute('data-cancelled')
		expect(Math.abs((await page.evaluate(() => window.scrollY)) - dragScroll)).toBeLessThan(3)
	})
}

test('graduation backdrops fit their text after the graph changes size on a phone', async ({
	page,
}) => {
	await page.setViewportSize({ width: 412, height: 800 })
	await openSingleDemo(page, 'distance')
	const graph = page.getByRole('group', { name: 'Distance Sensor: XZ plane view' })
	await expect(graph).toHaveAttribute('viewBox', '0 0 150 250')
	await expect
		.poll(() =>
			graph.evaluate((svg) => {
				const differences = Array.from(svg.querySelectorAll('text[id]'), (text) => {
					const backdrop = text.previousElementSibling as SVGRectElement
					const box = (text as SVGTextElement).getBBox()
					return Math.abs(backdrop.height.baseVal.value - box.height)
				})
				return differences.length > 0 && Math.max(...differences) < 1
			}),
		)
		.toBe(true)
})

test('dynamic grids follow the frame width', async ({ page }) => {
	for (const [demo, name, smallWidth, largeWidth, smallBox, largeBox] of [
		['distance', 'Distance Sensor: XZ plane view', 447, 448, '0 0 150 250', '0 0 200 200'],
		['distance', 'Distance Sensor: XZ plane view', 575, 576, '0 0 200 200', '0 0 400 300'],
		[
			'coordinates',
			'Interactive illustration of coordinate systems',
			447,
			448,
			'0 0 150 200',
			'0 0 200 150',
		],
		[
			'coordinates',
			'Interactive illustration of coordinate systems',
			575,
			576,
			'0 0 200 150',
			'0 0 400 200',
		],
	] as const) {
		await page.setViewportSize({ width: 800, height: 800 })
		await openSingleDemo(page, demo)
		await resizeLogicFrame(page, smallWidth)
		const graph = page.locator(`svg[aria-label="${name}"]`)
		await expect(graph).toHaveAttribute('viewBox', smallBox)
		await resizeLogicFrame(page, largeWidth)
		await expect(graph).toHaveAttribute('viewBox', largeBox)
		await resizeLogicFrame(page, smallWidth)
		await expect(graph).toHaveAttribute('viewBox', smallBox)
	}
})

test('telemetry rotations wrap below the tabs and distance cards keep their height', async ({
	page,
}) => {
	await page.setViewportSize({ width: 768, height: 900 })
	await openSingleDemo(page, 'telemetry')
	const tabs = page.getByText('Speed / Heading', { exact: true })
	const rotations = page.locator('[aria-label="Simple Telemetry: Z rotation view"]')
	for (const [width, wrapped] of [
		[575, true],
		[576, false],
	] as const) {
		await resizeLogicFrame(page, width)
		const tabsBox = await tabs.boundingBox()
		const rotationBox = await rotations.boundingBox()
		if (!tabsBox || !rotationBox) throw new Error('Missing telemetry controls')
		expect(rotationBox.y >= tabsBox.y + tabsBox.height).toBe(wrapped)
		expect(rotationBox.width).toBeGreaterThanOrEqual(64)
	}

	await openSingleDemo(page, 'distance')
	const card = page.getByText('Direct distance', { exact: true }).locator('..')
	const checkbox = page.locator('input[type="checkbox"]')
	const cardBox = await card.boundingBox()
	const checkboxBox = await checkbox.boundingBox()
	if (!cardBox || !checkboxBox) throw new Error('Missing distance controls')
	expect(cardBox.height).toBeLessThan(100)
	expect(checkboxBox.y).toBeGreaterThanOrEqual(cardBox.y)
})
