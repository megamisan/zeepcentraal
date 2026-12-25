import { expect } from '@playwright/test'

import { test, waitForNuxtHydration } from '../support/browser'
import {
	expectVehicleRotationViews,
	fieldControl,
	fieldLabel,
	openIsolatedLogicDemo,
	openSingleDemo,
	resizeLogicFrame,
} from '../support/logic-demo'
import { swipe } from '../support/touch'

test.use({ viewport: { width: 1280, height: 800 } })

test('force blocks interaction in a narrow frame and restores it on resize', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 700 })
	await openSingleDemo(page, 'force')
	await resizeLogicFrame(page, 576)
	const frame = page.getByTestId('force')
	const graph = frame.getByRole('group', { name: 'ForceGiver: XZ plane view' })
	const handle = graph.getByRole('group', { name: /Vehicle position/ })
	const mask = frame.locator('.logic-screen-mask')
	await expect(mask).toBeHidden()
	await expect(graph).toBeVisible()
	const graphBox = await graph.boundingBox()
	if (!graphBox) throw new Error('Missing force graph')
	expect(graphBox.width).toBeGreaterThan(250)
	await handle.focus()
	await expect(handle).toBeFocused()

	await resizeLogicFrame(page, 575)
	await expect(mask).toBeVisible()
	await expect(frame.locator('[inert]')).toHaveAttribute('aria-hidden', 'true')
	await expect(frame.locator('[aria-label^="Vehicle position"]')).not.toBeFocused()
	await expect(graph).toHaveCount(0)

	await resizeLogicFrame(page, 576)
	await expect(mask).toBeHidden()
	await expect(frame.locator('[inert]')).toHaveCount(0)
	await expect(graph).toBeVisible()
})

test('force graph follows frame breakpoints in both directions', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 800 })
	await openSingleDemo(page, 'force')
	const graph = page.locator('svg[aria-label="ForceGiver: XZ plane view"]')
	for (const [smallWidth, largeWidth, smallBox, largeBox] of [
		[447, 448, '0 0 150 150', '0 0 200 200'],
		[575, 576, '0 0 200 200', '0 0 250 250'],
		[767, 768, '0 0 250 250', '0 0 300 300'],
	] as const) {
		await resizeLogicFrame(page, smallWidth)
		await expect(graph).toHaveAttribute('viewBox', smallBox)
		await resizeLogicFrame(page, largeWidth)
		await expect(graph).toHaveAttribute('viewBox', largeBox)
		await resizeLogicFrame(page, smallWidth)
		await expect(graph).toHaveAttribute('viewBox', smallBox)
	}
})

test('force allows scrolling beside the graph and dragging its handles', async ({ page }, info) => {
	test.skip(info.project.name !== 'mobile', 'Requires Chromium touch input')
	await page.setViewportSize({ width: 1440, height: 800 })
	await page.goto('/wiki/level-editor/v18-logic/actions')
	await waitForNuxtHydration(page)
	await page.addStyleTag({
		content: 'html { scroll-behavior: auto !important; overflow-anchor: none; }',
	})
	const graph = page.getByRole('group', { name: 'ForceGiver: XZ plane view' })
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

	await openSingleDemo(page, 'force')
	const handle = graph.getByRole('group', { name: /Vehicle position/ })
	await handle.hover()
	const handleBox = await handle.boundingBox()
	if (!handleBox) throw new Error('Missing vehicle handle')
	const transform = await handle.getAttribute('transform')
	const dragScroll = await page.evaluate(() => window.scrollY)
	await handle.evaluate((element) => {
		element.addEventListener('pointercancel', () => element.setAttribute('data-cancelled', ''))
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

test('force mask leaves its introduction readable while blocking the demonstration', async ({
	page,
}) => {
	await page.setViewportSize({ width: 412, height: 800 })
	await openSingleDemo(page, 'force')
	const frame = page.getByTestId('force')
	const intro = frame.getByText('The vehicle starts at rest.', { exact: false })
	const mask = frame.locator('.logic-screen-mask')
	const graph = frame.locator('svg[aria-label="ForceGiver: XZ plane view"]')
	for (const width of [346, 480, 575]) {
		await resizeLogicFrame(page, width)
		await expect(intro).toBeVisible()
		await expect(mask).toBeVisible()
		expect(
			await intro.evaluate((element) => element.closest('[inert], [aria-hidden="true"]')),
		).toBeNull()
		const [introBox, maskBox, graphBox] = await Promise.all([
			intro.boundingBox(),
			mask.boundingBox(),
			graph.boundingBox(),
		])
		if (!introBox || !maskBox || !graphBox) throw new Error('Missing force layout')
		expect(maskBox.y).toBeGreaterThanOrEqual(introBox.y + introBox.height - 1)
		expect(maskBox.y).toBeLessThanOrEqual(graphBox.y + 1)
		expect(maskBox.y + maskBox.height).toBeGreaterThanOrEqual(graphBox.y + graphBox.height - 1)
		await expect(graph.locator('xpath=ancestor::*[@inert]')).toHaveCount(1)
	}
	await resizeLogicFrame(page, 576)
	await expect(intro).toBeVisible()
	await expect(mask).toBeHidden()
	await expect(graph.locator('xpath=ancestor::*[@inert]')).toHaveCount(0)
})

test('force scaled input uses a fast step of 100', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'force')
	const input = page.getByTestId('force').getByLabel('X', { exact: true })
	await input.press('PageUp')
	await expect(input).toHaveValue('100')
})

test('force fields stay joined when the available width narrows', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'force')
	await page.setViewportSize({ width: 360, height: 800 })
	const ports = page.getByTestId('force-ports')
	const field = (name: string) => ports.getByLabel(name, { exact: true }).locator('..')
	const [system, type, x, y, z] = ['System', 'Type', 'X', 'Y', 'Z'].map(field)
	if (!system || !type || !x || !y || !z) throw new Error('Missing force fields')
	const [systemBox, typeBox, xBox, yBox, zBox] = await Promise.all(
		[system, type, x, y, z].map((item) => item.boundingBox()),
	)
	if (!systemBox || !typeBox || !xBox || !yBox || !zBox)
		throw new Error('Missing force field bounds')
	expect(typeBox.y).toBeCloseTo(systemBox.y + systemBox.height, 0)
	expect(typeBox.width).toBeCloseTo(systemBox.width, 0)
	expect(yBox.y).toBeCloseTo(xBox.y, 0)
	expect(zBox.y).toBeCloseTo(xBox.y + xBox.height, 0)
	expect(zBox.x + zBox.width).toBeCloseTo(yBox.x, 0)
	for (const item of [type, z]) {
		await expect(fieldLabel(item)).toHaveCSS('border-top-width', '0px')
		await expect(fieldControl(item)).toHaveCSS('border-top-width', '0px')
	}
})

test('force rotation slider tracks keyboard, simulation, and reset changes', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	const rotation = force.getByRole('slider', { name: /^Y rotation;/ })
	await expect(rotation).toHaveAttribute('aria-valuemin', '-180')
	await expect(rotation).toHaveAttribute('aria-valuemax', '180')
	await rotation.focus()
	await page.keyboard.press('ArrowUp')
	await expect
		.poll(async () => Number(await rotation.getAttribute('aria-valuenow')))
		.toBeCloseTo(5, 5)
	await force.getByRole('button', { name: 'Reset vehicle' }).click()
	await expect(rotation).toHaveAttribute('aria-valuenow', '0')
	await force.getByLabel('System').selectOption('local rotation')
	await force.getByLabel('Y', { exact: true }).fill('10000')
	await force.getByLabel('Z', { exact: true }).fill('0')
	await force.getByLabel('Trigger', { exact: true }).fill('1')
	await page.clock.runFor(1000)
	await force.getByLabel('Trigger', { exact: true }).fill('0')
	await expect(rotation).not.toHaveAttribute('aria-valuenow', '0')
	await force.getByRole('button', { name: 'Reset vehicle' }).click()
	await expect(rotation).toHaveAttribute('aria-valuenow', '0')
})

test('force rotation keys increase and decrease their accessible angles', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	await expectVehicleRotationViews(force, 'Force Giver')
	for (const axis of ['X', 'Y', 'Z']) {
		const handle = force.getByRole('slider', { name: new RegExp(`^${axis} rotation;`) })
		const visual =
			axis === 'Y'
				? force.getByTestId('force-vehicle')
				: force
						.getByRole('group', { name: `Force Giver: ${axis} rotation view` })
						.locator('path[transform^="rotate"]')
		const before = await visual.getAttribute('transform')
		await handle.focus()
		for (const [key, expected] of [
			['ArrowRight', 5],
			['ArrowUp', 10],
			['ArrowLeft', 5],
			['ArrowDown', 0],
			['ArrowDown', -5],
		] as const) {
			await page.keyboard.press(key)
			await expect
				.poll(async () => Number(await handle.getAttribute('aria-valuenow')))
				.toBeCloseTo(expected, 3)
			if (key === 'ArrowRight')
				await expect(visual).not.toHaveAttribute('transform', before ?? '')
		}
		await force.getByRole('button', { name: 'Reset vehicle' }).click()
	}
})

test('force pitch handle folds pointer positions and stops at keyboard limits', async ({
	page,
}) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	const pitch = force.getByRole('slider', { name: /^X rotation;/ })
	await expect(pitch).toHaveAttribute('aria-valuemin', '-90')
	await expect(pitch).toHaveAttribute('aria-valuemax', '90')
	const dragTo = async (x: number, y: number) => {
		await pitch.locator('xpath=ancestor::*[local-name()="svg"]').scrollIntoViewIfNeeded()
		await pitch.hover()
		const box = await pitch.boundingBox()
		if (!box) throw new Error('Missing pitch handle')
		const target = await pitch.evaluate(
			(element, point) => {
				const matrix = element.closest('svg')?.getScreenCTM()
				if (!matrix) throw new Error('Missing graph transform')
				return new DOMPoint(32 + point.x, 32 + point.y).matrixTransform(matrix)
			},
			{ x, y },
		)
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
		await page.mouse.down()
		await page.mouse.move(target.x, target.y)
		await page.mouse.up()
	}
	const expectAngle = async (expected: number) => {
		await expect
			.poll(async () => Number(await pitch.getAttribute('aria-valuenow')))
			.toBeCloseTo(expected, 3)
	}
	await dragTo(-25, 25)
	await expectAngle(-45)
	await dragTo(-25, -25)
	await expectAngle(45)
	await dragTo(0, 0)
	await expectAngle(45)
	await pitch.focus()
	for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowRight')
	await expectAngle(90)
	for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowLeft')
	await expectAngle(-90)
	await force.getByRole('button', { name: 'Reset vehicle' }).click()
	await expectAngle(0)
})

test('force giver retains motion after trigger and allows reset only when disabled', async ({
	page,
}) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	const vehicle = force.getByTestId('force-vehicle')
	const vectors = vehicle.locator('path[stroke="#67e8f9"], path[stroke="#f59e0b"]')
	await expect(vectors).toHaveCount(0)
	await expect(force.getByText('Cyan: velocity. Orange: force projection.')).toHaveCount(0)
	const initial = await vehicle.getAttribute('transform')
	await force.getByLabel('Trigger', { exact: true }).fill('1')
	await expect(force.getByRole('button', { name: 'Reset vehicle' })).toBeDisabled()
	await page.clock.runFor(500)
	await force.getByLabel('Trigger', { exact: true }).fill('0')
	const moving = await vehicle.getAttribute('transform')
	await page.clock.runFor(500)
	await expect(vehicle).not.toHaveAttribute('transform', moving ?? '')
	await expect(vectors).toHaveCount(0)
	await force.getByRole('button', { name: 'Reset vehicle' }).click()
	await expect(vehicle).toHaveAttribute('transform', initial ?? '')
})

test('force giver position handle moves the vehicle with the keyboard', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	const vehicle = force.getByTestId('force-vehicle')
	const move = force.getByRole('group', { name: /Vehicle position/ })
	await expect(move).toHaveAttribute('tabindex', '0')
	await expect(force.getByText(/Keyboard: Tab selects a handle/)).toContainText(
		'disabled when Trigger is 1',
	)
	await move.focus()
	await page.keyboard.press('ArrowRight')
	await expect(vehicle).toHaveAttribute('transform', 'translate(155 150) rotate(0)')
})

test('force giver hides graph handles while triggered', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	await force.getByLabel('Trigger', { exact: true }).fill('1')
	await expect(force.getByRole('group', { name: /Vehicle position/ })).toHaveCount(0)
	for (const axis of ['X', 'Y', 'Z']) {
		const handle = force.getByRole('slider', {
			name: new RegExp(`^${axis} rotation;`),
		})
		await expect(handle).toHaveCount(0)
	}
	await expect(force.getByTestId('force-vehicle')).toBeVisible()
})

test('force giver restores graph handles after triggering', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	const vehicle = force.getByTestId('force-vehicle')
	const reset = force.getByRole('button', { name: 'Reset vehicle' })
	await force.getByLabel('Trigger', { exact: true }).fill('1')
	await force.getByLabel('Trigger', { exact: true }).fill('0')
	for (const axis of ['X', 'Y', 'Z']) {
		const handle = force.getByRole('slider', {
			name: new RegExp(`^${axis} rotation;`),
		})
		const visual =
			axis === 'Y'
				? vehicle
				: force
						.getByRole('group', { name: `Force Giver: ${axis} rotation view` })
						.locator('path[transform^="rotate"]')
		await handle.focus()
		await page.keyboard.press('ArrowRight')
		const transform = await visual.getAttribute('transform')
		const angle = Number(transform?.match(/rotate\(([^ )]+)/)?.[1])
		expect(angle).toBeCloseTo(axis === 'Y' ? 5 : -5, 0)
		await reset.click()
	}
	await force.getByLabel('Trigger', { exact: true }).fill('2')
	await force.getByLabel('Trigger', { exact: true }).fill('0')
	const move = force.getByRole('group', { name: /Vehicle position/ })
	await move.focus()
	await page.keyboard.press('ArrowRight')
	await expect(vehicle).toHaveAttribute('transform', 'translate(155 150) rotate(0)')
	await expect(force.locator('input[type="range"]')).toHaveCount(0)
})

test('force giver captures rotation handles without jumping and stops on release', async ({
	page,
}) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	const reset = force.getByRole('button', { name: 'Reset vehicle' })
	for (const axis of ['Y', 'X', 'Z']) {
		const handle = force.getByRole('slider', {
			name: new RegExp(`^${axis} rotation;`),
		})
		const vehicle =
			axis === 'Y'
				? force.getByTestId('force-vehicle')
				: force
						.getByRole('group', { name: `Force Giver: ${axis} rotation view` })
						.locator('path[transform^="rotate"]')
		await handle.evaluate((element, axis) => {
			const svg = element.closest('svg')
			if (!svg) throw new Error('Missing rotation graph')
			svg.style.width = axis === 'Y' ? '300px' : '128px'
			svg.style.height = axis === 'Y' ? '300px' : '128px'
		}, axis)
		await handle.focus()
		for (let step = 0; step < 9; step++) {
			await page.keyboard.press(axis === 'Y' ? 'ArrowRight' : 'ArrowLeft')
		}
		const before = await vehicle.getAttribute('transform')
		const box = await handle.boundingBox()
		if (!box || !before) throw new Error(`Missing ${axis} handle`)
		const offAxis = await handle.evaluate((element) => {
			if (!(element instanceof SVGGraphicsElement)) throw new Error('Missing SVG handle')
			const matrix = element.getCTM()
			if (!matrix) throw new Error('Missing handle transform')
			return [matrix.b, matrix.c]
		})
		for (const value of offAxis) expect(Math.abs(value)).toBeLessThan(0.000001)
		const x = box.x + box.width / 2 + 3
		const y = box.y + box.height / 2 + 2
		await page.mouse.move(x, y)
		await page.mouse.down()
		await page.mouse.move(x + 1, y)
		const moved = await vehicle.getAttribute('transform')
		const initialAngle = Number(before.match(/rotate\(([^ )]+)/)?.[1])
		const movedAngle = Number(moved?.match(/rotate\(([^ )]+)/)?.[1])
		expect(Math.abs(movedAngle - initialAngle)).toBeLessThan(3)
		await page.mouse.move(x + 45, y + 25)
		await expect(vehicle).not.toHaveAttribute('transform', before)
		await page.mouse.up()
		const released = await vehicle.getAttribute('transform')
		await page.mouse.move(x + 60, y + 40)
		await expect(vehicle).toHaveAttribute('transform', released ?? '')
		await reset.click()
		await handle.scrollIntoViewIfNeeded()
		const resetBox = await handle.boundingBox()
		if (!resetBox) throw new Error(`Missing ${axis} handle after reset`)
		const target = await handle.evaluate((element, targetAxis) => {
			const matrix = element.closest('svg')?.getScreenCTM()
			if (!matrix) throw new Error('Missing graph transform')
			const point = targetAxis === 'Y' ? new DOMPoint(170, 150) : new DOMPoint(50, 50)
			return point.matrixTransform(matrix)
		}, axis)
		await page.mouse.move(resetBox.x + resetBox.width / 2, resetBox.y + resetBox.height / 2)
		await page.mouse.down()
		await page.mouse.move(target.x, target.y)
		await page.mouse.up()
		await expect
			.poll(async () =>
				Number((await vehicle.getAttribute('transform'))?.match(/rotate\(([^ )]+)/)?.[1]),
			)
			.toBeCloseTo(45, 0)
		await reset.click()
	}
})

test('force giver graphical rotations orient local forces', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	const vehicle = force.getByTestId('force-vehicle')
	const trigger = force.getByLabel('Trigger', { exact: true })
	const reset = force.getByRole('button', { name: 'Reset vehicle' })
	await force.getByLabel('Z', { exact: true }).fill('0')
	await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000))

	for (const { axis, input, coordinate } of [
		{ axis: 'X', input: 'Y', coordinate: 1 },
		{ axis: 'Y', input: 'Z', coordinate: 0 },
		{ axis: 'Z', input: 'Y', coordinate: 0 },
	]) {
		const handle = force.getByRole('slider', { name: new RegExp(`^${axis} rotation;`) })
		await handle.focus()
		for (let step = 0; step < 9; step++) {
			await page.keyboard.press(axis === 'Y' ? 'ArrowRight' : 'ArrowLeft')
		}
		await force.getByLabel(input, { exact: true }).fill('10000')
		await trigger.fill('1')
		await page.clock.runFor(250)
		const transform = await vehicle.getAttribute('transform')
		const translation = transform?.match(/translate\(([^ ]+) ([^)]+)\)/)
		if (!translation) throw new Error('Missing vehicle position')
		expect(Number(translation[coordinate + 1])).toBeCloseTo(150 + Math.SQRT1_2 / 16, 5)
		await trigger.fill('0')
		await reset.click()
		await force.getByLabel(input, { exact: true }).fill('0')
	}
})

test('force giver captures the vehicle position with its grab offset and bounds', async ({
	page,
}) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	const graph = force.getByRole('group', { name: 'ForceGiver: XZ plane view' })
	const handle = force.getByRole('group', { name: /Vehicle position/ })
	const vehicle = force.getByTestId('force-vehicle')
	await graph.evaluate((element) => {
		element.style.width = '150px'
		element.style.height = '150px'
	})
	await handle.scrollIntoViewIfNeeded()
	const box = await handle.boundingBox()
	const graphBox = await graph.boundingBox()
	if (!box || !graphBox) throw new Error('Missing vehicle handle or graph')
	const x = box.x + box.width / 2 + 2
	const y = box.y + box.height / 2 + 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x + 1, y)
	const transform = await vehicle.getAttribute('transform')
	const position = Number(transform?.match(/translate\(([^ )]+)/)?.[1])
	expect(position).toBeCloseTo(152, 1)
	await page.mouse.move(graphBox.x + graphBox.width + 30, y)
	await expect(vehicle).toHaveAttribute('transform', 'translate(300 150) rotate(0)')
	await page.mouse.up()
	await page.mouse.move(x, y)
	await expect(vehicle).toHaveAttribute('transform', 'translate(300 150) rotate(0)')
})

test('force giver wraps at the graphic edge after moving beyond it', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	const vehicle = force.getByTestId('force-vehicle')
	const move = force.getByRole('group', { name: /Vehicle position/ })
	await force.getByLabel('Z', { exact: true }).fill('0')
	await move.focus()
	for (let step = 0; step < 30; step++) await page.keyboard.press('ArrowRight')
	await page.clock.runFor(250)
	await expect(vehicle).toHaveAttribute('transform', 'translate(300 150) rotate(0)')
	await force.getByLabel('X', { exact: true }).fill('10000')
	await force.getByLabel('Trigger', { exact: true }).fill('1')
	await page.clock.runFor(250)
	const transform = await vehicle.getAttribute('transform')
	const position = Number(transform?.match(/translate\(([^ )]+)/)?.[1])
	expect(position).toBeCloseTo(0.0625, 5)
})

test('force giver ignores pointer capture while active, including during a drag', async ({
	page,
}) => {
	await openIsolatedLogicDemo(page, 'force')
	const force = page.getByTestId('force')
	const handle = force.getByRole('group', { name: /Vehicle position/ })
	const vehicle = force.getByTestId('force-vehicle')
	const trigger = force.getByLabel('Trigger', { exact: true })
	await force.getByLabel('Z', { exact: true }).fill('0')
	await handle.scrollIntoViewIfNeeded()
	const box = await handle.boundingBox()
	if (!box) throw new Error('Missing vehicle handle')
	const scroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }))
	const initial = await vehicle.getAttribute('transform')
	await trigger.fill('1')
	await expect(handle).toHaveCount(0)
	const currentScroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }))
	const x = box.x + box.width / 2 + scroll.x - currentScroll.x
	const y = box.y + box.height / 2 + scroll.y - currentScroll.y
	await page.mouse.move(x, y)
	await page.mouse.down()
	await trigger.fill('0')
	await expect(handle).toBeVisible()
	await page.mouse.move(x + 30, y)
	await page.mouse.up()
	await expect(vehicle).toHaveAttribute('transform', initial ?? '')
	await handle.scrollIntoViewIfNeeded()
	const activeBox = await handle.boundingBox()
	if (!activeBox) throw new Error('Missing vehicle handle after deactivation')
	const activeX = activeBox.x + activeBox.width / 2
	const activeY = activeBox.y + activeBox.height / 2
	await page.mouse.move(activeX, activeY)
	await page.mouse.down()
	await page.mouse.move(activeX + 3, activeY)
	await expect(vehicle).not.toHaveAttribute('transform', initial ?? '')
	await trigger.fill('1')
	await expect(handle).toHaveCount(0)
	const stopped = await vehicle.getAttribute('transform')
	await trigger.fill('0')
	await expect(handle).toBeVisible()
	await page.mouse.move(activeX + 30, activeY)
	await page.mouse.up()
	await expect(vehicle).toHaveAttribute('transform', stopped ?? '')
	const restored = await handle.boundingBox()
	if (!restored) throw new Error('Missing restored vehicle handle')
	await page.mouse.move(restored.x + restored.width / 2, restored.y + restored.height / 2)
	await page.mouse.down()
	await page.mouse.move(restored.x + restored.width / 2 + 20, restored.y + restored.height / 2)
	await page.mouse.up()
	await expect(vehicle).not.toHaveAttribute('transform', stopped ?? '')
})

for (const axis of ['X', 'Y', 'Z']) {
	test(`force giver releases ${axis} rotation capture when activated`, async ({ page }) => {
		await openIsolatedLogicDemo(page, 'force')
		const force = page.getByTestId('force')
		const trigger = force.getByLabel('Trigger', { exact: true })
		const handle = force.getByRole('slider', { name: new RegExp(`^${axis} rotation;`) })
		await force.getByLabel('Z', { exact: true }).fill('0')
		await handle.scrollIntoViewIfNeeded()
		const box = await handle.boundingBox()
		if (!box) throw new Error(`Missing ${axis} rotation handle`)
		const x = box.x + box.width / 2
		const y = box.y + box.height / 2
		await page.mouse.move(x, y)
		await page.mouse.down()
		await page.mouse.move(x + 3, y + 2)
		const stopped = await handle.getAttribute('aria-valuenow')
		await trigger.fill('1')
		await expect(handle).toHaveCount(0)
		await trigger.fill('0')
		await expect(handle).toBeVisible()
		await page.mouse.move(x + 20, y + 15)
		await page.mouse.up()
		await expect(handle).toHaveAttribute('aria-valuenow', stopped ?? '')
		const restored = await handle.boundingBox()
		if (!restored) throw new Error(`Missing restored ${axis} rotation handle`)
		const restoredX = restored.x + restored.width / 2
		const restoredY = restored.y + restored.height / 2
		await page.mouse.move(restoredX, restoredY)
		await page.mouse.down()
		await page.mouse.move(restoredX + 10, restoredY + 10)
		await page.mouse.up()
		await expect(handle).not.toHaveAttribute('aria-valuenow', stopped ?? '')
	})
}

test('force giver controls fit the desktop wiki layout', async ({ page }) => {
	test.setTimeout(90_000)
	const width = 1440
	await page.setViewportSize({ width, height: 900 })

	await page.goto('/wiki/level-editor/v18-logic/actions')
	const ports = page.getByTestId('force-ports')
	await expect(ports).toBeVisible()
	await page.waitForFunction(() => {
		const root = document.querySelector('#__nuxt') as Element & {
			__vue_app__?: { config: { globalProperties: { $nuxt?: { isHydrating: boolean } } } }
		}
		return root?.__vue_app__?.config.globalProperties.$nuxt?.isHydrating === false
	})

	const demo = page.getByTestId('force-demo')
	const portBounds = await ports.boundingBox()
	if (!portBounds) throw new Error('Missing force port area')
	const graphics = page.getByTestId('force-graphics')
	const graphicsBounds = await graphics.boundingBox()
	if (!graphicsBounds) throw new Error('Missing force graphics')
	expect(graphicsBounds.x - (portBounds.x + portBounds.width)).toBeGreaterThanOrEqual(8)
	for (const axis of ['X', 'Z']) {
		const view = graphics.getByRole('group', { name: `${axis} rotation view` })
		const box = await view.boundingBox()
		if (!box) throw new Error(`Missing ${axis} rotation view`)
		expect(box.x).toBeGreaterThanOrEqual(graphicsBounds.x)
		expect(box.x + box.width).toBeLessThanOrEqual(graphicsBounds.x + graphicsBounds.width)
	}
	let previousBottom = portBounds.y
	for (const name of ['force-config', 'force-trigger', 'force-axes']) {
		const row = page.getByTestId(name)
		const rowBounds = await row.boundingBox()
		if (!rowBounds) throw new Error(`Missing ${name}`)
		expect(rowBounds.y).toBeGreaterThanOrEqual(previousBottom)
		previousBottom = rowBounds.y + rowBounds.height
		for (const field of await row.locator(':scope > *').all()) {
			const box = await field.boundingBox()
			if (!box) throw new Error(`Missing ${name} field`)
			expect(Math.abs(box.y - rowBounds.y)).toBeLessThanOrEqual(1)
			expect(box.x).toBeGreaterThanOrEqual(portBounds.x - 1)
			expect(box.x + box.width).toBeLessThanOrEqual(portBounds.x + portBounds.width + 1)
		}
	}
	for (const control of ['Trigger', 'X', 'Y', 'Z', 'System', 'Type']) {
		const box = await demo.getByLabel(control, { exact: true }).boundingBox()
		if (!box) throw new Error(`Missing ${control} at ${width}px`)
		expect(box.x).toBeGreaterThanOrEqual(0)
		expect(box.x + box.width).toBeLessThanOrEqual(width)
		expect(box.width).toBeGreaterThan(30)
	}
	const systemBounds = await demo.getByLabel('System', { exact: true }).boundingBox()
	const typeBounds = await demo.getByLabel('Type', { exact: true }).boundingBox()
	if (!systemBounds || !typeBounds) throw new Error('Missing force selectors')
	expect(typeBounds.y).toBeCloseTo(systemBounds.y, 0)
	expect(typeBounds.x).toBeGreaterThanOrEqual(systemBounds.x + systemBounds.width)
	const triggerBounds = await demo.getByLabel('Trigger', { exact: true }).boundingBox()
	if (!triggerBounds) throw new Error('Missing trigger field')
	expect(triggerBounds.width).toBeLessThanOrEqual(100)
	await expect(demo.getByRole('button', { name: 'Reset vehicle' })).toBeVisible()
	const trigger = demo.getByLabel('Trigger', { exact: true })
	for (const value of ['2', '-3']) {
		await trigger.fill(value)
		await expect(trigger).toHaveValue(value)
	}
	await demo.getByLabel('System', { exact: true }).selectOption('world rotation')
	await demo.getByLabel('Type', { exact: true }).selectOption('velocity change')
	await expect(demo.getByLabel('System', { exact: true })).toHaveValue('world rotation')
	await expect(demo.getByLabel('Type', { exact: true })).toHaveValue('velocity change')
	await expect(demo.getByLabel('System', { exact: true })).toHaveAttribute(
		'title',
		'world rotation',
	)
	await expect(demo.getByLabel('Type', { exact: true })).toHaveAttribute(
		'title',
		'velocity change',
	)
	await demo.getByLabel('System', { exact: true }).focus()
	await page.keyboard.press('Tab')
	await expect(demo.getByLabel('Type', { exact: true })).toBeFocused()
	await page.keyboard.press('Tab')
	await expect(trigger).toBeFocused()
})

test('force giver controls wrap without clipping behind the small-screen mask', async ({
	page,
}) => {
	test.setTimeout(90_000)
	// The side menu is open from 1024px, which leaves a narrow demo again.
	for (const width of [412, 640, 1024]) {
		await page.setViewportSize({ width, height: 900 })
		await page.goto('/wiki/level-editor/v18-logic/actions')
		await waitForNuxtHydration(page)
		const demo = page.getByTestId('force-demo')
		await expect(demo.getByText('This screen is too small', { exact: false })).toBeVisible()
		for (const name of ['force-config', 'force-axes']) {
			const group = demo.getByTestId(name)
			const groupBox = await group.boundingBox()
			if (!groupBox) throw new Error(`Missing ${name}`)
			for (const field of await group.locator('[data-logic-demo-field]').all()) {
				const box = await field.boundingBox()
				if (!box) throw new Error(`Missing ${name} field`)
				expect(box.x).toBeGreaterThanOrEqual(groupBox.x - 1)
				expect(box.x + box.width).toBeLessThanOrEqual(groupBox.x + groupBox.width + 1)
			}
		}
		if (width === 412) {
			const config = demo.getByTestId('force-config').locator('[data-logic-demo-field]')
			const system = await config.nth(0).boundingBox()
			const type = await config.nth(1).boundingBox()
			if (!system || !type) throw new Error('Missing Force Giver selectors')
			expect(type.y).toBeCloseTo(system.y + system.height, 0)
			await expect(fieldLabel(config.nth(0))).toHaveCSS('border-bottom-left-radius', '0px')
			await expect(fieldLabel(config.nth(1))).toHaveCSS('border-top-width', '0px')
			await expect(fieldControl(config.nth(1))).toHaveCSS('border-top-width', '0px')
		}
		if (width < 640) {
			const axes = demo.getByTestId('force-axes').locator('[data-logic-demo-field]')
			const x = await axes.nth(0).boundingBox()
			const z = await axes.nth(2).boundingBox()
			if (!x || !z) throw new Error('Missing Force Giver axes')
			expect(z.y).toBeGreaterThan(x.y)
		}
	}
})
