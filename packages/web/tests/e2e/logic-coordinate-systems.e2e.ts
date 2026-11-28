import { expect } from '@playwright/test'

import { test } from '../support/browser'
import {
	expectVehicleKeyboardControls,
	openSingleDemo,
	resizeLogicFrame,
} from '../support/logic-demo'

test.use({ viewport: { width: 1280, height: 800 } })

test('Interactive illustration of coordinate systems describes its keyboard controls', async ({
	page,
}) => {
	await expectVehicleKeyboardControls(
		page,
		'coordinates',
		'Interactive illustration of coordinate systems',
		/Y rotation/,
	)
	const graph = page.getByRole('group', {
		name: 'Interactive illustration of coordinate systems',
	})
	const vehicle = graph.locator('path[fill="purple"]').first().locator('..')
	await graph.getByRole('group', { name: /Vehicle position/ }).focus()
	await page.keyboard.press('ArrowRight')
	await expect(vehicle).toHaveAttribute('transform', 'translate(215 90) rotate(0)')
	await graph.getByRole('slider', { name: /^Y rotation/ }).focus()
	await page.keyboard.press('ArrowRight')
	await expect(vehicle).toHaveAttribute('transform', 'translate(215 90) rotate(5)')
})

test('coordinate graph enlarges its content and turns portrait in a narrow frame', async ({
	page,
}) => {
	await page.setViewportSize({ width: 412, height: 900 })
	await openSingleDemo(page, 'coordinates')
	const graph = page.locator('svg[aria-label="Interactive illustration of coordinate systems"]')
	const vehicle = graph.locator('path[fill="purple"]').first()
	const relativeWidths: number[] = []
	for (const [width, viewBox] of [
		[360, '0 0 150 200'],
		[447, '0 0 150 200'],
		[448, '0 0 200 150'],
		[575, '0 0 200 150'],
		[576, '0 0 400 200'],
	] as const) {
		await resizeLogicFrame(page, width)
		await expect(graph).toHaveAttribute('viewBox', viewBox)
		const graphBox = await graph.boundingBox()
		const vehicleBox = await vehicle.boundingBox()
		if (!graphBox || !vehicleBox) throw new Error('Missing coordinate graph or vehicle')
		expect(graphBox.height > graphBox.width).toBe(width < 448)
		relativeWidths.push(vehicleBox.width / graphBox.width)
	}
	const [mobile, , tablet, , desktop] = relativeWidths
	if (mobile === undefined || tablet === undefined || desktop === undefined) {
		throw new Error('Missing graph measurements')
	}
	expect(mobile).toBeGreaterThan(desktop * 2)
	expect(tablet).toBeGreaterThan(desktop * 1.5)
})

test('coordinate handles retain accurate pointer scaling after resizing from mobile', async ({
	page,
}) => {
	await page.setViewportSize({ width: 412, height: 900 })
	await openSingleDemo(page, 'coordinates')
	const graph = page.locator('svg[aria-label="Interactive illustration of coordinate systems"]')
	await expect(graph).toHaveAttribute('viewBox', '0 0 150 200')
	await page.setViewportSize({ width: 1024, height: 900 })
	await expect(graph).toHaveAttribute('viewBox', '0 0 400 200')
	const handle = graph.getByRole('group', { name: /Vehicle position/ })
	await expect(handle).toBeVisible()
	await handle.scrollIntoViewIfNeeded()
	const graphBox = await graph.boundingBox()
	const handleBox = await handle.boundingBox()
	if (!graphBox || !handleBox) throw new Error('Missing coordinate graph or handle')
	const x = handleBox.x + handleBox.width / 2
	const y = handleBox.y + handleBox.height / 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x + 40, y)
	await page.mouse.up()
	const transform = await handle.getAttribute('transform')
	const actual = Number(transform?.match(/translate\(([^ )]+)/)?.[1])
	expect(actual).toBeCloseTo(210 + (40 * 400) / graphBox.width, 1)
})

test('keyboard movement uses the resized viewBox limits', async ({ page }) => {
	await page.setViewportSize({ width: 412, height: 900 })
	await openSingleDemo(page, 'coordinates')
	const graph = page.locator('svg[aria-label="Interactive illustration of coordinate systems"]')
	await expect(graph).toHaveAttribute('viewBox', '0 0 150 200')
	await page.setViewportSize({ width: 1024, height: 900 })
	await expect(graph).toHaveAttribute('viewBox', '0 0 400 200')
	const handle = graph.getByRole('group', { name: /Vehicle position/ })
	await handle.click()
	await expect(handle).toBeFocused()
	for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowRight')
	await expect(handle).toHaveAttribute('transform', 'translate(310 90)')
})

test('disconnects SVG size observers when the demo unmounts', async ({ page }) => {
	await page.addInitScript(() => {
		const NativeMutationObserver = window.MutationObserver
		const tracked = new WeakSet<MutationObserver>()
		let active = 0
		window.MutationObserver = class extends NativeMutationObserver {
			observe(target: Node, options?: MutationObserverInit) {
				if (
					target instanceof SVGSVGElement &&
					target.getAttribute('aria-label') ===
						'Interactive illustration of coordinate systems'
				) {
					tracked.add(this)
					document.documentElement.dataset.svgSizeObservers = String(++active)
				}
				super.observe(target, options)
			}

			disconnect() {
				if (tracked.delete(this)) {
					document.documentElement.dataset.svgSizeObservers = String(--active)
				}
				super.disconnect()
			}
		}
	})
	await openSingleDemo(page, 'coordinates')
	await expect(page.locator('html')).toHaveAttribute('data-svg-size-observers', '2')
	await page.evaluate(() => {
		const fixture = document.getElementById('fixture') as
			(HTMLElement & { __vue_app__?: { unmount: () => void } }) | null
		if (!fixture?.__vue_app__) throw new Error('Missing fixture Vue app')
		fixture.__vue_app__.unmount()
	})
	await expect(page.locator('html')).toHaveAttribute('data-svg-size-observers', '0')
})
