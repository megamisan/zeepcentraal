import { expect, type Locator } from '@playwright/test'

import { test, waitForNuxtHydration } from '../support/browser'
import {
	expectJoinedPortFields,
	openIsolatedLogicDemo,
	openSingleDemo,
} from '../support/logic-demo'
import { swipe } from '../support/touch'

test('light graphs allow swiping outside the handle and dragging the handle', async ({
	page,
}, info) => {
	test.skip(info.project.name !== 'mobile', 'Requires Chromium touch input')
	await page.setViewportSize({ width: 412, height: 800 })
	await openSingleDemo(page, 'light')
	await page.addStyleTag({ content: 'body { padding-bottom: 1200px; scroll-behavior: auto }' })
	const graphs = page.getByRole('region', { name: 'Light graphs' })
	await graphs.scrollIntoViewIfNeeded()
	const bounds = await graphs.boundingBox()
	if (!bounds) throw new Error('Missing light graphs')
	await swipe(page, bounds.x + bounds.width * 0.8, bounds.y + bounds.height * 0.4, -250, 0)
	await expect
		.poll(() =>
			graphs.evaluate((element) =>
				Math.abs(element.scrollWidth - element.clientWidth - element.scrollLeft),
			),
		)
		.toBeLessThan(2)
	const handle = graphs.getByRole('slider', { name: 'Spotlight orientation' })
	const handleBox = await handle.boundingBox()
	if (!handleBox) throw new Error('Missing spotlight handle')
	const before = await handle.getAttribute('aria-valuenow')
	await swipe(
		page,
		handleBox.x + handleBox.width / 2,
		handleBox.y + handleBox.height / 2,
		40,
		-30,
	)
	await expect(handle).not.toHaveAttribute('aria-valuenow', before ?? '')
	const beforeScroll = await page.evaluate(() => window.scrollY)
	const second = await graphs.boundingBox()
	if (!second) throw new Error('Missing light graphs')
	await swipe(page, second.x + second.width * 0.2, second.y + second.height * 0.5, 0, -100)
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(beforeScroll + 20)
	await graphs.scrollIntoViewIfNeeded()
	const scrolled = await graphs.boundingBox()
	if (!scrolled) throw new Error('Missing light graphs')
	await swipe(page, scrolled.x + scrolled.width * 0.2, scrolled.y + scrolled.height * 0.4, 250, 0)
	await expect.poll(() => graphs.evaluate((element) => element.scrollLeft)).toBeLessThan(2)
})

test('dynamic light describes its keyboard controls', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'light')
	await expect(
		page.getByTestId('light').getByText(/Keyboard: Tab selects the spotlight handle/),
	).toContainText('Arrows rotate')
})

test('dynamic light ports have the documented initial values', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'light')
	const light = page.getByTestId('light')
	for (const [name, value] of Object.entries({
		I: '1000',
		R: '254',
		G: '240',
		B: '138',
		S: '100000',
		A: '9000',
	})) {
		await expect(light.getByLabel(name, { exact: true })).toHaveValue(value)
	}
})

test('small layouts can switch between both light graphs', async ({ page }) => {
	await page.setViewportSize({ width: 640, height: 900 })
	await page.goto('/wiki/level-editor/v18-logic/actions')
	await waitForNuxtHydration(page)
	const graphs = page.getByRole('region', { name: 'Light graphs' })
	const point = page.getByRole('button', { name: 'Point', exact: true })
	const spot = page.getByRole('button', { name: 'Spotlight', exact: true })
	await expect(point).toBeVisible()
	await expect(spot).toBeVisible()
	await expect(point).toHaveAttribute('aria-pressed', 'true')
	await spot.click()
	await expect(spot).toHaveAttribute('aria-pressed', 'true')
	await expect.poll(() => graphs.evaluate((element) => element.scrollLeft)).toBeGreaterThan(200)
	const spotlight = graphs.getByRole('slider', { name: 'Spotlight orientation' })
	await spotlight.focus()
	await page.keyboard.press('ArrowRight')
	await expect(spotlight).toHaveAttribute('aria-valuenow', '181')
	await point.click()
	await expect(point).toHaveAttribute('aria-pressed', 'true')
	await expect.poll(() => graphs.evaluate((element) => element.scrollLeft)).toBeLessThan(2)

	await page.setViewportSize({ width: 768, height: 900 })
	await expect(point).toBeHidden()
	const bounds = await graphs.evaluate((element) => {
		const children = Array.from(element.children, (child) => child.getBoundingClientRect())
		return { region: element.getBoundingClientRect().toJSON(), children }
	})
	expect(bounds.children).toHaveLength(2)
	for (const child of bounds.children) {
		expect(child.left).toBeGreaterThanOrEqual(bounds.region.left - 1)
		expect(child.right).toBeLessThanOrEqual(bounds.region.right + 1)
	}
})

test('dynamic light color inputs update and clamp both gradients', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'light')
	const light = page.getByTestId('light')
	const input = (name: string): Locator => light.getByLabel(name, { exact: true })
	const gradients = light.locator('radialGradient')
	for (const [name, value, color] of [
		['R', '12', 'rgb(12, 240, 138)'],
		['G', '34', 'rgb(12, 34, 138)'],
		['B', '56', 'rgb(12, 34, 56)'],
	]) {
		await input(name).fill(value)
		for (const gradient of await gradients.all()) {
			await expect(gradient.locator('stop').first()).toHaveAttribute('stop-color', color)
		}
	}
	await input('R').fill('-1')
	await input('B').fill('999')
	await expect(gradients.first().locator('stop').first()).toHaveAttribute(
		'stop-color',
		'rgb(0, 34, 255)',
	)
	await expect(input('R')).toHaveValue('0')
	await expect(input('B')).toHaveValue('255')
	for (const name of ['R', 'G', 'B']) {
		await expect(input(name)).toHaveAttribute('min', '0')
		await expect(input(name)).toHaveAttribute('max', '255')
		await input(name).fill('-1')
		await expect(input(name)).toHaveValue('0')
		await input(name).fill('256')
		await expect(input(name)).toHaveValue('255')
	}
})

test('dynamic light intensity controls visibility and opacity', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'light')
	const light = page.getByTestId('light')
	const input = light.getByLabel('I', { exact: true })
	const point = light.getByTestId('point-light-shape')
	const sector = light.getByTestId('spot-light-shape')
	const gradients = light.locator('radialGradient')
	await input.fill('500')
	await expect(gradients.first().locator('stop').first()).toHaveAttribute('stop-opacity', '0.425')
	await input.fill('0')
	await expect(point).toHaveCount(0)
	await expect(sector).toHaveCount(0)
	await input.fill('-1')
	await expect(point).toHaveCount(0)
	await input.fill('1000')
	await expect(point).toBeVisible()
})

test('dynamic light cone angle updates the spotlight and clamps its input', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'light')
	const light = page.getByTestId('light')
	const input = (name: string): Locator => light.getByLabel(name, { exact: true })
	const sector = light.getByTestId('spot-light-shape')
	const initialPath = await sector.getAttribute('d')
	await expect(input('A')).toHaveAttribute('min', '100')
	await expect(input('A')).toHaveAttribute('max', '17900')
	await input('A').fill('4500')
	await expect(sector).not.toHaveAttribute('d', initialPath ?? '')
	await input('A').fill('100')
	const minPath = await sector.getAttribute('d')
	await input('A').fill('-1')
	await input('A').blur()
	await expect(sector).toHaveAttribute('d', minPath ?? '')
	await expect(input('A')).toHaveValue('100')
	await input('A').fill('17900')
	const maxPath = await sector.getAttribute('d')
	await input('A').fill('20000')
	await input('A').blur()
	await expect(sector).toHaveAttribute('d', maxPath ?? '')
	await expect(input('A')).toHaveValue('17900')
	await input('A').fill('')
	await input('A').pressSequentially('4500')
	await input('A').blur()
	await expect(input('A')).toHaveValue('4500')
	await input('A').fill('1')
	await input('A').fill('')
	await input('A').blur()
	await expect(input('A')).toHaveValue('100')
})

test('dynamic light range changes both light shapes', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'light')
	const light = page.getByTestId('light')
	const input = (name: string): Locator => light.getByLabel(name, { exact: true })
	const point = light.getByTestId('point-light-shape')
	const sector = light.getByTestId('spot-light-shape')
	const gradients = light.locator('radialGradient')
	await expect(point).toHaveAttribute('r', '200')
	await input('S').fill('50000')
	await expect(point).toHaveAttribute('r', '100')
	await input('S').fill('1')
	await expect(point).toHaveAttribute('r', '0.002')
	await expect(gradients.first()).toHaveAttribute('r', '0.002')
	await input('S').fill('200000')
	await expect(point).toHaveAttribute('r', '400')
	await expect(gradients.first()).toHaveAttribute('r', '400')
	await expect(light.locator('svg').first()).toHaveAttribute('viewBox', '0 0 300 300')
	for (const shape of [point, sector]) {
		await expect(shape).not.toHaveAttribute('stroke')
	}
	for (const svg of await light.locator('svg').all()) {
		await expect(svg).toHaveCSS('overflow', 'hidden')
	}
	await input('S').fill('0')
	await expect(point).toHaveCount(0)
	await expect(sector).toHaveCount(0)
	await input('S').fill('-1')
	await expect(point).toHaveCount(0)
})

test('dynamic light ports are interactive on the hydrated wiki page', async ({ page }) => {
	test.setTimeout(90_000)
	await page.goto('/wiki/level-editor/v18-logic/actions')
	await waitForNuxtHydration(page)
	const range = page.getByTestId('light-shape').getByLabel('S', { exact: true })
	await range.fill('50000')
	await expect(page.getByTestId('point-light-shape')).toHaveAttribute('r', '100')
})

test('dynamic light ports stay compact with joined borders', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openSingleDemo(page, 'light')
	const ports = page.getByTestId('light-ports')
	const bounds = await ports.boundingBox()
	if (!bounds) throw new Error('Missing light ports')
	for (const name of ['light-intensity', 'light-color', 'light-shape']) {
		const row = page.getByTestId(name)
		await expectJoinedPortFields(row)
		for (const field of await row.locator(':scope > *').all()) {
			const box = await field.boundingBox()
			if (!box) throw new Error('Missing light port field')
			expect(box.x).toBeGreaterThanOrEqual(bounds.x - 1)
			expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1)
		}
	}
	for (const field of await page.getByTestId('light-color').locator('input').all()) {
		const box = await field.boundingBox()
		if (!box) throw new Error('Missing color field')
		expect(box.width).toBeGreaterThan(48)
	}
})

test('spotlight direction can be changed without rotating the point light', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'light')
	const light = page.getByTestId('light')
	const spot = light.getByRole('group', { name: 'Dynamic Light: Spotlight' }).locator('g')
	const point = light.locator('svg').first()
	const handle = light.getByRole('slider', { name: 'Spotlight orientation' })
	const spotButton = light.getByRole('button', { name: 'Spotlight', exact: true })
	if (await spotButton.isVisible()) {
		await spotButton.click()
		await expect
			.poll(() =>
				light
					.getByRole('region', { name: 'Light graphs' })
					.evaluate((element) =>
						Math.abs(element.scrollWidth - element.clientWidth - element.scrollLeft),
					),
			)
			.toBeLessThan(1)
	}
	await expect(handle).toHaveAttribute('aria-valuemin', '0')
	await expect(handle).toHaveAttribute('aria-valuemax', '360')
	await expect(handle).toHaveAttribute('aria-valuenow', '180')
	await expect(spot).toHaveAttribute('transform', 'translate(150 150) rotate(180)')
	await handle.focus()
	await page.keyboard.press('ArrowRight')
	await expect(spot).toHaveAttribute('transform', 'translate(150 150) rotate(181)')
	await expect(handle).toHaveAttribute('aria-valuenow', '181')
	await page.keyboard.press('ArrowUp')
	await expect(spot).toHaveAttribute('transform', 'translate(150 150) rotate(182)')
	await page.keyboard.press('ArrowDown')
	await expect(spot).toHaveAttribute('transform', 'translate(150 150) rotate(181)')
	await page.keyboard.press('ArrowLeft')
	await expect(spot).toHaveAttribute('transform', 'translate(150 150) rotate(180)')
	const indicatorBox = await spot.locator('circle').last().boundingBox()
	const handleBox = await handle.boundingBox()
	const svgBox = await light.locator('svg').nth(1).boundingBox()
	if (!indicatorBox || !handleBox || !svgBox) throw new Error('Missing spotlight or handle')
	expect(handleBox.x + handleBox.width / 2).toBeCloseTo(
		indicatorBox.x + indicatorBox.width / 2,
		1,
	)
	expect(handleBox.y + handleBox.height / 2).toBeCloseTo(
		indicatorBox.y + indicatorBox.height / 2,
		1,
	)
	await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
	await page.mouse.down()
	await page.mouse.move(svgBox.x + svgBox.width * 0.9, svgBox.y + svgBox.height / 2)
	await page.mouse.up()
	await expect(spot).toHaveAttribute('transform', 'translate(150 150) rotate(90)')
	await expect(handle).toHaveAttribute('aria-valuenow', '90')
	await expect(point.locator('circle').first()).not.toHaveAttribute('transform')
	const movedHandle = await handle.boundingBox()
	if (!movedHandle) throw new Error('Missing spotlight handle')
	await page.mouse.move(
		movedHandle.x + movedHandle.width / 2,
		movedHandle.y + movedHandle.height / 2,
	)
	await page.mouse.down()
	await page.mouse.move(svgBox.x + svgBox.width / 2, svgBox.y + svgBox.height * 0.1)
	await page.mouse.up()
	await expect(spot).toHaveAttribute('transform', 'translate(150 150) rotate(0)')
	await handle.focus()
	await page.keyboard.press('ArrowDown')
	await expect(handle).toHaveAttribute('aria-valuenow', '359')
	await page.keyboard.press('ArrowUp')
	await expect(handle).toHaveAttribute('aria-valuenow', '0')
})
