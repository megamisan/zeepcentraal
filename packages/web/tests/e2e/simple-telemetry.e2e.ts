import { fileURLToPath } from 'node:url'

import { expect, type Page } from '@playwright/test'

import { getBuildAssetsDir } from '../../config/buildAssets'
import { test } from '../support/browser'
import {
	expectVehicleKeyboardControls,
	expectVehicleRotationViews,
	openSingleDemo,
	resizeLogicFrame,
} from '../support/logic-demo'

test.setTimeout(120_000)
test.use({ viewport: { width: 1280, height: 800 } })

test('telemetry mask leaves its introduction readable and releases interaction', async ({
	page,
}) => {
	await page.setViewportSize({ width: 800, height: 700 })
	await openSingleDemo(page, 'telemetry')
	await resizeLogicFrame(page, 576)
	const frame = page.getByTestId('telemetry')
	const graph = frame.locator('svg[aria-label="Simple Telemetry: XZ plane view"]')
	const accessibleGraph = frame.getByRole('group', { name: 'Simple Telemetry: XZ plane view' })
	const handle = graph.locator('[aria-label^="Vehicle position"]')
	const intro = frame.getByText('This demo shows how telemetry values change', { exact: false })
	const mask = frame.locator('.logic-screen-mask')
	await expect(mask).toBeHidden()
	await expect(accessibleGraph).toBeVisible()
	const graphBox = await graph.boundingBox()
	if (!graphBox) throw new Error('Missing telemetry graph')
	expect(graphBox.width).toBeGreaterThan(250)
	const box = await handle.boundingBox()
	if (!box) throw new Error('Missing vehicle handle')
	await handle.focus()
	await expect(handle).toBeFocused()
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
	await page.mouse.down()
	await resizeLogicFrame(page, 575)
	await expect(mask).toBeVisible()
	await expect(intro).toBeVisible()
	expect(
		await intro.evaluate((element) => element.closest('[inert], [aria-hidden="true"]')),
	).toBeNull()
	await expect(frame.locator('[inert]')).toHaveAttribute('aria-hidden', 'true')
	await expect(graph.locator('xpath=ancestor::*[@inert]')).toHaveCount(1)
	await expect(handle).not.toBeFocused()
	await expect(accessibleGraph).toHaveCount(0)
	const position = await handle.getAttribute('transform')
	await page.mouse.move(box.x + 50, box.y + 50)
	await page.mouse.up()
	await expect(handle).toHaveAttribute('transform', position ?? '')
	await resizeLogicFrame(page, 576)
	await expect(mask).toBeHidden()
	await expect(graph.locator('xpath=ancestor::*[@inert]')).toHaveCount(0)
	await expect(accessibleGraph).toBeVisible()
})

async function openFixture(page: Page) {
	await page.setViewportSize({ width: 1280, height: 800 })
	const entry = fileURLToPath(
		new URL('../fixtures/simple-telemetry.ts', import.meta.url),
	).replaceAll('\\', '/')
	const script = `${getBuildAssetsDir(process.env.NUXT_BUILD_REVISION)}@fs/${entry.replace(/^\/+/, '')}`
	const alert = fileURLToPath(new URL('../fixtures/logic-alert.ts', import.meta.url)).replaceAll(
		'\\',
		'/',
	)
	const alertScript = `${getBuildAssetsDir(process.env.NUXT_BUILD_REVISION)}@fs/${alert.replace(/^\/+/, '')}`
	await page.route('**/@nuxt/ui/**/runtime/components/Alert.vue*', (route) =>
		route.fulfill({
			contentType: 'application/javascript',
			body: `export { default } from "${alertScript}"`,
		}),
	)
	await page.route('**/__simple-telemetry-fixture', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>svg[width="300"]{width:300px;height:auto}.demo{width:800px}</style></head><body><main id="fixture" class="demo"></main><script type="module" src="${script}"></script></body></html>`,
		}),
	)
	await page.goto('/__simple-telemetry-fixture')
	await expect(page.getByRole('button', { name: 'Reset' })).toBeVisible()
}

async function value(page: Page, name: string) {
	return page.getByText(name, { exact: true }).locator('..').locator('div').nth(1)
}

async function drag(page: Page, handle: string, origin: string, x: number, y: number) {
	const target = page.getByTestId(handle)
	const box = await target.boundingBox()
	if (!box) throw new Error(`Missing ${handle}`)
	const coordinates = await page.getByTestId(origin).evaluate(
		(element, point) => {
			const svg = element.closest('svg')
			if (!svg) throw new Error('Missing fixture SVG')
			const rect = element.getBoundingClientRect()
			const root = svg.getBoundingClientRect()
			return {
				x: rect.left + point.x * (root.width / Number(svg.getAttribute('width'))),
				y: rect.top + point.y * (root.height / Number(svg.getAttribute('height'))),
			}
		},
		{ x, y },
	)
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
	await page.mouse.down()
	await page.mouse.move(coordinates.x, coordinates.y)
	await page.mouse.up()
}

test('telemetry tabs remain joined on one scrollable row behind the mask', async ({ page }) => {
	await page.setViewportSize({ width: 412, height: 800 })
	await openSingleDemo(page, 'telemetry')
	const tabs = page.locator('.button-group button')
	await expect(tabs).toHaveCount(4)
	const boxes = await Promise.all((await tabs.all()).map((tab) => tab.boundingBox()))
	for (let index = 1; index < boxes.length; index++) {
		const previous = boxes[index - 1]
		const current = boxes[index]
		if (!previous || !current) throw new Error('Missing telemetry tabs')
		expect(current.y).toBeCloseTo(previous.y, 0)
		expect(current.x).toBeCloseTo(previous.x + previous.width, 0)
		await expect(tabs.nth(index)).toHaveCSS('border-left-width', '0px')
	}
	const scroll = tabs.first().locator('../..')
	expect(await scroll.evaluate((element) => element.scrollWidth)).toBeGreaterThan(
		await scroll.evaluate((element) => element.clientWidth),
	)
})

test('updates all telemetry tabs for horizontal velocity and pitch', async ({ page }) => {
	await openFixture(page)
	await expectVehicleRotationViews(page, 'Simple Telemetry')
	await drag(page, 'velocity-handle', 'vehicle-origin', 0, -48)
	await expect(await value(page, 'Velocity magnitude')).toHaveText('10,000')
	await drag(page, 'pitch-handle', 'pitch-origin', 0, 25)
	await expect(await value(page, 'Up Dot Vector')).toHaveText('0')
	await page.getByRole('button', { name: 'Drift / Local' }).click()
	await expect(await value(page, 'Drift angle')).toHaveText('0')
	await expect(await value(page, 'Local X')).toHaveText('0')
	await expect(await value(page, 'Local Y')).toHaveText('-10,000')
	await expect(await value(page, 'Local Z')).toHaveText('0')
	await page.getByRole('button', { name: 'Global / Compass' }).click()
	await expect(await value(page, 'Global X')).toHaveText('0')
	await expect(await value(page, 'Global Y')).toHaveText('0')
	await expect(await value(page, 'Global Z')).toHaveText('10,000')
	await expect(await value(page, 'Global compass')).toHaveText('0')
	await page.getByRole('button', { name: 'Euler / Lookat' }).click()
	await expect(await value(page, 'Angle X')).toHaveText('-9,000')
	await expect(await value(page, 'Angle Y')).toHaveText('0')
	await expect(await value(page, 'Angle Z')).toHaveText('0')
	await expect(await value(page, 'Lookat X')).toHaveText('-0')
	await expect(await value(page, 'Lookat Y')).toHaveText('10,000')
	await expect(await value(page, 'Lookat Z')).toHaveText('-1')
})

test('touch dragging rotation handles keeps control without scrolling the page', async ({
	page,
}, testInfo) => {
	test.skip(testInfo.project.name !== 'mobile', 'Requires mobile Chromium touch input')
	await openFixture(page)
	await page.setViewportSize({ width: 1280, height: 500 })
	await page.addStyleTag({ content: 'body { padding-top: 600px; padding-bottom: 1200px }' })
	const cdp = await page.context().newCDPSession(page)

	for (const axis of ['X', 'Z']) {
		const handle = page.getByRole('slider', { name: new RegExp(`^${axis} rotation;`) })
		await handle.scrollIntoViewIfNeeded()
		const box = await handle.boundingBox()
		if (!box) throw new Error(`Missing ${axis} rotation handle`)
		const x = box.x + box.width / 2
		const y = box.y + box.height / 2
		const scrollBefore = await page.evaluate(() => window.scrollY)
		const before = await handle.getAttribute('aria-valuenow')
		await handle.evaluate((element) => {
			element.addEventListener('pointercancel', () =>
				element.setAttribute('data-cancelled', ''),
			)
		})
		await cdp.send('Input.dispatchTouchEvent', {
			type: 'touchStart',
			touchPoints: [{ x, y }],
		})
		for (const distance of [10, 25]) {
			await cdp.send('Input.dispatchTouchEvent', {
				type: 'touchMove',
				touchPoints: [{ x, y: y - distance }],
			})
		}
		await expect(handle).not.toHaveAttribute('aria-valuenow', before ?? '')
		const midway = await handle.getAttribute('aria-valuenow')
		for (const distance of [40, 60]) {
			await cdp.send('Input.dispatchTouchEvent', {
				type: 'touchMove',
				touchPoints: [{ x, y: y - distance }],
			})
		}
		await expect(handle).not.toHaveAttribute('aria-valuenow', midway ?? '')
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
		await expect(handle).not.toHaveAttribute('data-cancelled')
		expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore)
	}

	const scrollBefore = await page.evaluate(() => window.scrollY)
	await cdp.send('Input.dispatchTouchEvent', {
		type: 'touchStart',
		touchPoints: [{ x: 900, y: 400 }],
	})
	for (const y of [370, 340, 310, 280]) {
		await cdp.send('Input.dispatchTouchEvent', {
			type: 'touchMove',
			touchPoints: [{ x: 900, y }],
		})
	}
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBefore)
})

test('connects movement, rotation and velocity controls to telemetry and reset', async ({
	page,
}) => {
	await openFixture(page)
	await drag(page, 'move-handle', 'vehicle-origin', 20, -10)
	await expect(page.getByTestId('vehicle-origin').locator('..')).toHaveAttribute(
		'transform',
		'translate(180 130) rotate(0)',
	)
	await drag(page, 'rotation-handle', 'vehicle-origin', 15, 15)
	await expect(await value(page, 'Global Y-axis')).toHaveText('9,000')
	await drag(page, 'roll-handle', 'roll-origin', 0, 25)
	await expect(await value(page, 'Up Dot Vector')).toHaveText('0')
	await drag(page, 'velocity-handle', 'vehicle-origin', 100, 0)
	await expect(await value(page, 'Velocity magnitude')).toHaveText('20,000')
	await page.getByRole('button', { name: 'Global / Compass' }).click()
	await expect(await value(page, 'Global X')).toHaveText('20,000')
	await page.getByRole('button', { name: 'Reset' }).click()
	await expect(await value(page, 'Global X')).toHaveText('0')
	await expect(page.getByTestId('vehicle-origin').locator('..')).toHaveAttribute(
		'transform',
		'translate(160 140) rotate(0)',
	)
	await page.getByRole('button', { name: 'Speed / Heading' }).click()
	await expect(await value(page, 'Up Dot Vector')).toHaveText('100')
	await drag(page, 'velocity-handle', 'vehicle-origin', 0, -48)
	await expect(await value(page, 'Velocity magnitude')).toHaveText('10,000')
})

test('pitch handle folds pointer positions and stops at keyboard limits', async ({ page }) => {
	await openFixture(page)
	const pitch = page.getByRole('slider', { name: /^X rotation;/ })
	await expect(pitch).toHaveAttribute('aria-valuemin', '-90')
	await expect(pitch).toHaveAttribute('aria-valuemax', '90')
	await page.getByRole('button', { name: 'Euler / Lookat' }).click()

	await drag(page, 'pitch-handle', 'pitch-origin', -25, 25)
	await expect(pitch).toHaveAttribute('aria-valuenow', '-45')
	await expect(await value(page, 'Angle X')).toHaveText('-4,500')
	await drag(page, 'pitch-handle', 'pitch-origin', -25, -25)
	await expect(pitch).toHaveAttribute('aria-valuenow', '45')
	await drag(page, 'pitch-handle', 'pitch-origin', 0, 0)
	await expect(pitch).toHaveAttribute('aria-valuenow', '45')

	await pitch.focus()
	for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowRight')
	await expect(pitch).toHaveAttribute('aria-valuenow', '90')
	await expect(await value(page, 'Angle X')).toHaveText('9,000')
	for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowLeft')
	await expect(pitch).toHaveAttribute('aria-valuenow', '-90')
	await expect(await value(page, 'Angle X')).toHaveText('-9,000')
	await page.getByRole('button', { name: 'Reset' }).click()
	await expect(pitch).toHaveAttribute('aria-valuenow', '0')
})

test('rotation keys increase and decrease displayed Euler angles', async ({ page }) => {
	await openFixture(page)
	await page.getByRole('button', { name: 'Euler / Lookat' }).click()
	for (const axis of ['X', 'Y', 'Z']) {
		const handle = page.getByRole('slider', { name: new RegExp(`^${axis} rotation;`) })
		await handle.focus()
		for (const [key, expected] of [
			['ArrowRight', 5],
			['ArrowUp', 10],
			['ArrowLeft', 5],
			['ArrowDown', 0],
			['Alt+ArrowUp', 1],
			['Alt+ArrowDown', 0],
		] as const) {
			await page.keyboard.press(key)
			await expect(handle).toHaveAttribute('aria-valuenow', String(expected))
			await expect(await value(page, `Angle ${axis}`)).toHaveText(
				new Intl.NumberFormat('en-US').format(expected * 100),
			)
		}
		await page.keyboard.press('ArrowDown')
		const expected = axis === 'Y' ? 355 : -5
		await expect(handle).toHaveAttribute('aria-valuenow', String(expected))
		await expect(await value(page, `Angle ${axis}`)).toHaveText(
			new Intl.NumberFormat('en-US').format(expected * 100),
		)
		await page.getByRole('button', { name: 'Reset' }).click()
	}
})

test('Euler signals use an equivalent representation at vertical pitch', async ({ page }) => {
	await openFixture(page)
	const note = page.getByText('The demo limits its X control', { exact: false })
	await expect(note).toHaveCount(0)
	await page.getByRole('button', { name: 'Euler / Lookat' }).click()
	await expect(note).toBeVisible()
	const yaw = page.getByRole('slider', { name: /^Y rotation;/ })
	const roll = page.getByRole('slider', { name: /^Z rotation;/ })
	const pitch = page.getByRole('slider', { name: /^X rotation;/ })
	await yaw.focus()
	for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight')
	await roll.focus()
	for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowLeft')
	await pitch.focus()
	for (let i = 0; i < 17; i++) await page.keyboard.press('ArrowLeft')
	await expect(await value(page, 'Angle X')).toHaveText('-8,500')
	await expect(await value(page, 'Angle Y')).toHaveText('3,500')
	await expect(await value(page, 'Angle Z')).toHaveText('-4,500')
	await page.keyboard.press('ArrowLeft')
	await expect(await value(page, 'Angle X')).toHaveText('-9,000')
	await expect(await value(page, 'Angle Y')).toHaveText('35,000')
	await expect(await value(page, 'Angle Z')).toHaveText('0')
	await page.keyboard.press('ArrowRight')
	await expect(await value(page, 'Angle Y')).toHaveText('3,500')
	await expect(await value(page, 'Angle Z')).toHaveText('-4,500')
	await page.getByRole('button', { name: 'Speed / Heading' }).click()
	await expect(note).toHaveCount(0)
})

test('Simple Telemetry: XZ plane view describes its keyboard controls', async ({ page }) => {
	const instructions = await expectVehicleKeyboardControls(
		page,
		'telemetry',
		'Simple Telemetry: XZ plane view',
		/^Y rotation/,
	)
	await expect(instructions).toContainText('Alt: finer rotation')
})
