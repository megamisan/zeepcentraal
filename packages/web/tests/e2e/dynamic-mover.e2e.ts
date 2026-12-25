import { expect, type Locator, type Page } from '@playwright/test'

import { test } from '../support/browser'
import { openIsolatedLogicDemo, openSingleDemo, resizeLogicFrame } from '../support/logic-demo'

test.beforeEach(async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 })
})

test('mover graph follows the frame breakpoint in both directions', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 800 })
	await openSingleDemo(page, 'mover')
	const graph = page.locator(
		'svg[aria-label="Dynamic Mover: Mover animation setup and illustration"]',
	)
	for (const [width, viewBox] of [
		[575, '0 0 300 150'],
		[576, '0 0 600 300'],
		[575, '0 0 300 150'],
	] as const) {
		await resizeLogicFrame(page, width)
		await expect(graph).toHaveAttribute('viewBox', viewBox)
	}
})

async function expectHandleCenter(handle: Locator, x: number, y: number): Promise<void> {
	await expect
		.poll(() =>
			handle.evaluate((element) => {
				if (!(element instanceof SVGRectElement))
					throw new Error('Expected a rectangular handle')
				const matrix = element.transform.baseVal.consolidate()?.matrix
				if (!matrix) throw new Error('Missing handle transform')
				const center = new DOMPoint(
					element.x.baseVal.value + element.width.baseVal.value / 2,
					element.y.baseVal.value + element.height.baseVal.value / 2,
				).matrixTransform(matrix)
				return [Math.round(center.x * 1000) / 1000, Math.round(center.y * 1000) / 1000]
			}),
		)
		.toEqual([x, y])
}

test('mover handles and speed shortcuts match their keyboard instructions', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	const start = mover.getByRole('group', { name: /start handle/ })
	const target = mover.getByRole('group', { name: /target handle/ })
	const speed = mover.getByRole('slider', { name: /speed handle/ })
	await expect(speed).toHaveAttribute('aria-valuemin', '1')
	await expect(speed).toHaveAttribute('aria-valuemax', '9223372036854775807')
	await expect(speed).toHaveAttribute('aria-valuenow', '2')
	await expect(speed).toHaveAttribute('aria-orientation', 'vertical')
	await expect(mover.getByText(/Keyboard: Tab selects a handle/)).toContainText('End for minimum')
	await expect(target).toHaveAttribute('tabindex', '0')
	await start.focus()
	const initial = await start.getAttribute('transform')
	await page.keyboard.press('ArrowRight')
	await expect(start).not.toHaveAttribute('transform', initial ?? '')
	await speed.focus()
	for (const [key, duration] of [
		['ArrowUp', '7'],
		['Alt+ArrowUp', '8'],
		['Shift+ArrowUp', '18'],
		['End', '1'],
		['ArrowRight', '6'],
		['ArrowLeft', '1'],
	]) {
		await page.keyboard.press(key)
		await expect(speed.locator('title')).toHaveText(`Speed: ${duration} s`)
		await expect(speed).toHaveAttribute('aria-valuenow', duration)
	}
})

test('mover samples signals and displays a one-tick arrival pulse', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	await mover.getByLabel('M', { exact: true }).fill('1')
	await page.clock.runFor(2000)
	await expect(mover.locator('output').first()).toHaveText('1')
	await page.clock.runFor(250)
	await expect(mover.locator('output').first()).toHaveText('0')
})

test('mover input signals remain unrestricted', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	for (const name of ['M', 'R', 'I']) {
		const input = mover.getByLabel(name, { exact: true })
		await input.fill('2')
		await expect(input).toHaveValue('2')
		await input.fill('-3')
		await expect(input).toHaveValue('-3')
	}
})

test('small mover graph allows direct mouse and touch interaction with every handle', async ({
	page,
}) => {
	await page.setViewportSize({ width: 412, height: 900 })
	await openSingleDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	await mover.evaluate((element) => {
		element.style.width = '312px'
	})
	await expect(mover.getByRole('group', { name: 'Select a mover handle to drag' })).toHaveCount(0)
	await expect(
		mover.getByRole('group', { name: 'Dynamic Mover: Mover animation setup and illustration' }),
	).toHaveAttribute('viewBox', '0 0 300 150')
	const cdp = await page.context().newCDPSession(page)
	for (const [name, role] of [
		['start', 'group'],
		['target', 'group'],
		['speed', 'slider'],
	] as const) {
		const handle = mover.getByRole(role, { name: new RegExp(`${name} handle`) })
		await handle.scrollIntoViewIfNeeded()
		const box = await handle.boundingBox()
		if (!box) throw new Error(`Missing ${name} handle`)
		expect(box.width).toBeGreaterThanOrEqual(name === 'speed' ? 18 : 36)
		expect(box.height).toBeGreaterThanOrEqual(name === 'speed' ? 18 : 36)
		expect(
			await handle.evaluate((element) => {
				const box = element.getBoundingClientRect()
				return (
					document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) ===
					element
				)
			}),
		).toBe(true)
		const before = await handle.getAttribute('transform')
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
		await page.mouse.down()
		await page.mouse.move(
			box.x + box.width / 2 + (name === 'speed' ? 0 : 20),
			box.y + box.height / 2 - (name === 'speed' ? 15 : 0),
		)
		await page.mouse.up()
		await expect(handle).not.toHaveAttribute('transform', before ?? '')
		const touchBox = await handle.boundingBox()
		if (!touchBox) throw new Error(`Missing ${name} handle after mouse drag`)
		const x = touchBox.x + touchBox.width / 2
		const y = touchBox.y + touchBox.height / 2
		const beforeTouch = await handle.getAttribute('transform')
		const startBox = await mover.getByRole('group', { name: /start handle/ }).boundingBox()
		if (!startBox) throw new Error('Missing start handle')
		await cdp.send('Input.dispatchTouchEvent', {
			type: 'touchStart',
			touchPoints: [{ x, y }],
		})
		await cdp.send('Input.dispatchTouchEvent', {
			type: 'touchMove',
			touchPoints: [
				{
					x: name === 'speed' ? (x + 3 * (startBox.x + startBox.width / 2)) / 4 : x + 20,
					y: name === 'speed' ? (y + 3 * (startBox.y + startBox.height / 2)) / 4 : y,
				},
			],
		})
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
		await expect(handle).not.toHaveAttribute('transform', beforeTouch ?? '')
	}
	await cdp.detach()
})

test('mover ports stay on separate compact rows without wrapping', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openSingleDemo(page, 'mover')
	const ports = page.getByTestId('mover-ports')
	const inputs = page.getByTestId('mover-inputs')
	const outputs = page.getByTestId('mover-outputs')
	await expect(inputs.locator('input')).toHaveCount(3)
	await expect(outputs.locator('output')).toHaveCount(2)
	const bounds = await ports.boundingBox()
	const inputRow = await inputs.boundingBox()
	const outputRow = await outputs.boundingBox()
	if (!bounds || !inputRow || !outputRow) throw new Error('Missing mover port rows')
	expect(outputRow.y).toBeGreaterThanOrEqual(inputRow.y + inputRow.height)
	for (const row of [inputs, outputs]) {
		const fields = await row.locator(':scope > *').all()
		const boxes = await Promise.all(fields.map((field) => field.boundingBox()))
		const first = boxes[0]
		if (!first) throw new Error('Missing mover port group')
		for (const box of boxes) {
			if (!box) throw new Error('Missing mover port group')
			expect(box.y).toBeCloseTo(first.y, 0)
			expect(box.x).toBeGreaterThanOrEqual(bounds.x - 1)
			expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1)
		}
	}
	for (const field of await ports.locator('input, output').all()) {
		const box = await field.boundingBox()
		if (!box) throw new Error('Missing mover port field')
		expect(box.width).toBeLessThanOrEqual(60)
	}
})

test('mover positions use the graph origin and its upward vertical axis', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	const start = mover.getByRole('group', { name: /start handle/ })
	const target = mover.getByRole('group', { name: /target handle/ })
	const path = mover.getByTestId('mover-path')
	await expect(path).toHaveAttribute('x1', '310')
	await expect(path).toHaveAttribute('y1', '140')
	await start.focus()
	await page.keyboard.press('ArrowLeft')
	await page.keyboard.press('ArrowLeft')
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('ArrowDown')
	await expect(path).toHaveAttribute('x1', '300')
	await expect(path).toHaveAttribute('y1', '150')
	await expectHandleCenter(target, 300, 118)
})

test('moving the start preserves a negative target displacement at the graph edges', async ({
	page,
}) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	const graph = mover.getByRole('group', {
		name: 'Dynamic Mover: Mover animation setup and illustration',
	})
	const start = mover.getByRole('group', { name: /start handle/ })
	const target = mover.getByRole('group', { name: /target handle/ })
	const graphBox = await graph.boundingBox()
	if (!graphBox) throw new Error('Missing mover graph')

	async function dragTo(handle: Locator, x: number, y: number): Promise<void> {
		const box = await handle.boundingBox()
		if (!box || !graphBox) throw new Error('Missing mover handle or graph')
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
		await page.mouse.down()
		await page.mouse.move(x, y)
		await page.mouse.up()
	}

	await dragTo(target, graphBox.x - 100, graphBox.y + graphBox.height + 100)
	await expectHandleCenter(target, 0, 300)
	await dragTo(start, graphBox.x + graphBox.width + 100, graphBox.y - 100)
	await expectHandleCenter(start, 595, 5)
	await expectHandleCenter(target, 285, 165)
	await dragTo(start, graphBox.x - 100, graphBox.y + graphBox.height + 100)
	await expectHandleCenter(start, 315, 135)
	await expectHandleCenter(target, 5, 295)
})

test('mover keeps the target handle usable when it reaches the edge', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	const graph = mover.getByRole('group', {
		name: 'Dynamic Mover: Mover animation setup and illustration',
	})
	const target = mover.getByRole('group', { name: /target handle/ })
	const platform = mover.getByTestId('mover-platform')
	await expect(platform.locator('rect')).toHaveAttribute('fill', 'none')
	const graphBox = await graph.boundingBox()
	const targetBox = await target.boundingBox()
	if (!graphBox || !targetBox) throw new Error('Missing mover graph or target')
	expect(await graph.getAttribute('viewBox')).toBe('0 0 600 300')
	await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2)
	await page.mouse.down()
	await page.mouse.move(graphBox.x + graphBox.width + 100, graphBox.y + graphBox.height + 100)
	await page.mouse.up()
	await mover.getByLabel('M', { exact: true }).fill('1')
	for (let tick = 0; tick < 8; tick++) {
		await page.clock.runFor(250)
		await expect(platform).toBeVisible()
	}
	await expectHandleCenter(target, 600, 300)
	await target.scrollIntoViewIfNeeded()
	const visibleGraphBox = await graph.boundingBox()
	const edgeBox = await target.boundingBox()
	if (!visibleGraphBox || !edgeBox) throw new Error('Missing mover graph or target at edge')
	const x = edgeBox.x + edgeBox.width / 2 - (10 * visibleGraphBox.width) / 600
	const y = edgeBox.y + edgeBox.height / 2 - (10 * visibleGraphBox.height) / 300
	expect(x).toBeLessThan(visibleGraphBox.x + visibleGraphBox.width)
	expect(y).toBeLessThan(visibleGraphBox.y + visibleGraphBox.height)
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x - visibleGraphBox.width / 10, y - visibleGraphBox.height / 10)
	await page.mouse.up()
	await expectHandleCenter(target, 540, 270)
})

async function openScaledMover(page: Page) {
	await openIsolatedLogicDemo(page, 'mover')
	await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000))
	const mover = page.getByTestId('mover')
	const graph = mover.getByRole('group', {
		name: 'Dynamic Mover: Mover animation setup and illustration',
	})
	await graph.evaluate((svg) => {
		svg.style.width = '300px'
		svg.style.height = 'auto'
	})
	const graphBox = await graph.boundingBox()
	if (!graphBox) throw new Error('Missing mover graph')
	const start = mover.getByRole('group', { name: /start handle/ })
	const target = mover.getByRole('group', { name: /target handle/ })
	const speed = mover.getByRole('slider', { name: /speed handle/ })

	async function drag(handle: Locator, dx: number, dy: number, offset = 0): Promise<void> {
		await handle.scrollIntoViewIfNeeded()
		const box = await handle.boundingBox()
		if (!box || !graphBox) throw new Error('Missing mover handle or graph')
		const x = box.x + box.width / 2 + offset
		const y = box.y + box.height / 2 + offset
		await page.mouse.move(x, y)
		await page.mouse.down()
		await page.mouse.move(x + (dx * graphBox.width) / 600, y + (dy * graphBox.height) / 300)
		await page.mouse.up()
	}

	return { mover, graphBox, start, target, speed, drag }
}

test('mover captures scaled handles and stops moving them after release', async ({ page }) => {
	const { graphBox, start, target, speed, drag } = await openScaledMover(page)
	await expect(start).toHaveJSProperty('tagName', 'rect')
	await drag(start, 40, -20, 5)
	await expectHandleCenter(start, 350, 120)
	await expectHandleCenter(target, 350, 88)
	await page.mouse.move(graphBox.x, graphBox.y)
	await expectHandleCenter(start, 350, 120)
	await drag(target, -60, 30)
	await expectHandleCenter(target, 290, 118)
	await expectHandleCenter(start, 350, 120)
	await drag(speed, 150, 5, 3)
	await expectHandleCenter(speed, 350, 120)
})

test('mover speed handle changes the speed of a running platform', async ({ page }) => {
	const { mover, start, target, speed, drag } = await openScaledMover(page)
	await drag(start, 40, -20, 5)
	await drag(target, -60, 30)
	await drag(speed, 150, 5, 3)
	await mover.getByLabel('M', { exact: true }).fill('1')
	await page.clock.runFor(1000)
	await expect(mover.getByTestId('mover-platform')).toHaveAttribute(
		'transform',
		'translate(350 120)',
	)
	await drag(speed, -300, -10)
	await expectHandleCenter(speed, 290, 118)
	await page.clock.runFor(250)
	await expect(mover.getByTestId('mover-platform')).toHaveAttribute(
		'transform',
		'translate(335 119.5)',
	)
})

test('moving the scaled start with the keyboard preserves the target displacement', async ({
	page,
}) => {
	const { start, target } = await openScaledMover(page)
	await start.focus()
	await page.keyboard.press('ArrowLeft')
	await expectHandleCenter(start, 305, 140)
	await expectHandleCenter(target, 305, 108)
})

test('mover ignores a secondary-button drag', async ({ page }) => {
	const { start } = await openScaledMover(page)
	const box = await start.boundingBox()
	if (!box) throw new Error('Missing start handle')
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
	await page.mouse.down({ button: 'right' })
	await page.mouse.move(box.x + box.width, box.y + box.height)
	await page.mouse.up({ button: 'right' })
	await expectHandleCenter(start, 310, 140)
})

test('mover handles support keyboard movement at different graphic sizes', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	const graph = mover.getByRole('group', {
		name: 'Dynamic Mover: Mover animation setup and illustration',
	})
	const start = mover.getByRole('group', { name: /start handle/ })
	const target = mover.getByRole('group', { name: /target handle/ })
	const speed = mover.getByRole('slider', { name: /speed handle/ })
	const speedCircle = speed.locator('..').locator('circle')
	await expect(start).toHaveAttribute('tabindex', '0')
	for (const width of [300, 600]) {
		await graph.evaluate((svg, size) => {
			svg.style.width = `${size}px`
			svg.style.height = 'auto'
		}, width)
		const before = await target.evaluate((element) => {
			if (!(element instanceof SVGRectElement))
				throw new Error('Expected a rectangular handle')
			const matrix = element.transform.baseVal.consolidate()?.matrix
			if (!matrix) throw new Error('Missing handle transform')
			return { x: matrix.e, y: matrix.f }
		})
		await target.focus()
		await page.keyboard.press('ArrowRight')
		await expectHandleCenter(target, before.x + 5, before.y)
	}
	const before = Number(await speedCircle.getAttribute('cx'))
	await speed.focus()
	await page.keyboard.press('ArrowUp')
	await expect
		.poll(async () => Number(await speedCircle.getAttribute('cx')))
		.toBeCloseTo(before + (320 - 310) * (1 / 7 - 1 / 2), 2)
	await page.keyboard.press('ArrowDown')
	await expect
		.poll(async () => Number(await speedCircle.getAttribute('cx')))
		.toBeCloseTo(before, 2)
})

test('mover handle titles show current coordinates and traversal time', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	const start = mover.getByRole('group', { name: /start handle/ })
	const target = mover.getByRole('group', { name: /target handle/ })
	const speed = mover.getByRole('slider', { name: /speed handle/ })
	await expect(start.locator('title')).toHaveText('Start: (X: 10, Z: 10)')
	await expect(target.locator('title')).toHaveText('Target: (X: 0, Z: 32)')
	await expect(speed.locator('title')).toHaveText('Speed: 2 s')
	await start.focus()
	await page.keyboard.press('ArrowLeft')
	await expect(start.locator('title')).toHaveText('Start: (X: 5, Z: 10)')
	await expect(target.locator('title')).toHaveText('Target: (X: 0, Z: 32)')
	await target.focus()
	await page.keyboard.press('ArrowUp')
	await expect(target.locator('title')).toHaveText('Target: (X: 0, Z: 37)')
	await speed.focus()
	await page.keyboard.press('ArrowLeft')
	await expect(speed.locator('title')).toHaveText('Speed: 1 s')
	await page.keyboard.press('ArrowRight')
	await expect(speed.locator('title')).toHaveText('Speed: 6 s')
	await page.keyboard.press('ArrowUp')
	await expect(speed.locator('title')).toHaveText('Speed: 11 s')
	await page.keyboard.press('ArrowDown')
	await expect(speed.locator('title')).toHaveText('Speed: 6 s')
	await page.keyboard.press('ArrowUp')
	await page.keyboard.press('Home')
	await expect(speed.locator('title')).toHaveText('Speed: 11 s')
	await page.keyboard.press('Shift+ArrowUp')
	await expect(speed.locator('title')).toHaveText('Speed: 21 s')
	await page.keyboard.press('Shift+ArrowDown')
	await expect(speed.locator('title')).toHaveText('Speed: 11 s')
	await page.keyboard.press('Shift+ArrowDown')
	await expect(speed.locator('title')).toHaveText('Speed: 1 s')
	await page.keyboard.press('Shift+ArrowDown')
	await expect(speed.locator('title')).toHaveText('Speed: 1 s')
	await page.keyboard.press('Shift+ArrowUp')
	await page.keyboard.press('End')
	await expect(speed.locator('title')).toHaveText('Speed: 1 s')
})

test('mover formats fractional coordinates and snaps pointer speed down to whole seconds', async ({
	page,
}) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	const graph = mover.getByRole('group', {
		name: 'Dynamic Mover: Mover animation setup and illustration',
	})
	const target = mover.getByRole('group', { name: /target handle/ })
	const speed = mover.getByRole('slider', { name: /speed handle/ })
	await graph.scrollIntoViewIfNeeded()
	const graphBox = await graph.boundingBox()
	const targetBox = await target.boundingBox()
	if (!graphBox || !targetBox) throw new Error('Missing mover graph or target')
	const scale = graphBox.width / 600
	const x = targetBox.x + targetBox.width / 2
	const y = targetBox.y + targetBox.height / 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x + 0.6 * scale, y + 0.6 * scale)
	await page.mouse.up()
	await expect(target.locator('title')).toHaveText('Target: (X: 1, Z: 31)')

	const currentGraphBox = await graph.boundingBox()
	if (!currentGraphBox) throw new Error('Missing mover graph')
	const currentScale = currentGraphBox.width / 600
	const startX = currentGraphBox.x + 310 * currentScale
	const startY = currentGraphBox.y + 140 * currentScale
	const endX = currentGraphBox.x + 310.6 * currentScale
	const endY = currentGraphBox.y + 108.6 * currentScale
	const speedBox = await speed.boundingBox()
	if (!speedBox) throw new Error('Missing speed handle')
	await page.mouse.move(speedBox.x + speedBox.width / 2, speedBox.y + speedBox.height / 2)
	await page.mouse.down()
	async function moveToRatio(ratio: number): Promise<void> {
		await page.mouse.move(startX + (endX - startX) * ratio, startY + (endY - startY) * ratio)
	}
	await moveToRatio(0.4)
	await expect(speed.locator('title')).toHaveText('Speed: 2 s')
	await moveToRatio(0.24)
	await expect(speed.locator('title')).toHaveText('Speed: 4 s')
	await page.mouse.up()
	await mover.getByLabel('M', { exact: true }).fill('1')
	await page.clock.runFor(1000)
	const position = await mover.getByTestId('mover-platform').evaluate((element) => {
		const transform = (element as SVGGElement).transform.baseVal.consolidate()
		if (!transform) throw new Error('Missing platform transform')
		return { x: transform.matrix.e, y: transform.matrix.f }
	})
	expect(position.x).toBeCloseTo(310.15, 2)
	expect(position.y).toBeCloseTo(132.15, 2)
	const snappedSpeed = await speed.boundingBox()
	if (!snappedSpeed) throw new Error('Missing speed handle')
	await page.mouse.move(
		snappedSpeed.x + snappedSpeed.width / 2,
		snappedSpeed.y + snappedSpeed.height / 2,
	)
	await page.mouse.down()
	await moveToRatio(0.8)
	await expect(speed.locator('title')).toHaveText('Speed: 1 s')
	await moveToRatio(-0.2)
	await expect(speed.locator('title')).toHaveText('Speed: 9,223,372,036,854,775,807 s')
	await page.mouse.up()
	await speed.focus()
	await page.keyboard.press('Shift+ArrowUp')
	await expect(speed.locator('title')).toHaveText('Speed: 9,223,372,036,854,775,807 s')
	await page.keyboard.press('ArrowUp')
	await expect(speed.locator('title')).toHaveText('Speed: 9,223,372,036,854,775,807 s')
	await page.keyboard.press('Alt+ArrowDown')
	await expect(speed.locator('title')).toHaveText('Speed: 9,223,372,036,854,775,806 s')
	await page.keyboard.press('Shift+ArrowDown')
	await expect(speed.locator('title')).toHaveText('Speed: 9,223,372,036,854,775,796 s')
	await page.keyboard.press('End')
	await expect(speed.locator('title')).toHaveText('Speed: 1 s')
})

test('mover speed handle highlights on hover and capture', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	const speed = mover.getByRole('slider', { name: /speed handle/ })
	const circle = speed.locator('..').locator('circle')
	await expect(speed.locator('title')).toHaveText('Speed: 2 s')
	await expect(circle).toHaveAttribute('fill', 'none')
	await expect(circle).toHaveAttribute('stroke', 'aquamarine')
	await expect(circle).toHaveAttribute('stroke-width', '2')
	await speed.hover()
	await expect(circle).toHaveAttribute('fill', 'white')
	await page.mouse.down()
	await expect(circle).toHaveAttribute('fill', 'none')
	await expect(circle).toHaveAttribute('stroke', 'aquamarine')
	await page.mouse.up()
	await expect(circle).toHaveAttribute('fill', 'white')
	await speed.focus()
	await expect(circle).toHaveAttribute('stroke', 'orange')
	await page.mouse.move(0, 0)
	await expect(circle).toHaveAttribute('fill', 'none')
	await expect(circle).toHaveAttribute('stroke', 'orange')
	await speed.evaluate((element) => element.blur())
	await expect(circle).toHaveAttribute('stroke', 'aquamarine')
})

test('mover start remains draggable when the speed handle overlaps it', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	const graph = mover.getByRole('group', {
		name: 'Dynamic Mover: Mover animation setup and illustration',
	})
	const start = mover.getByRole('group', { name: /start handle/ })
	const speed = mover.getByRole('slider', { name: /speed handle/ })
	const startBox = await start.boundingBox()
	const graphBox = await graph.boundingBox()
	if (!startBox || !graphBox) throw new Error('Missing mover handle or graph')
	const speedBox = await speed.boundingBox()
	if (!speedBox) throw new Error('Missing speed handle')
	await page.mouse.move(speedBox.x + speedBox.width / 2, speedBox.y + speedBox.height / 2)
	await page.mouse.down()
	await page.mouse.move(startBox.x + startBox.width / 2, startBox.y + startBox.height)
	await page.mouse.up()
	const scale = graphBox.width / 600
	const x = startBox.x + startBox.width / 2 + 12 * scale
	const y = startBox.y + startBox.height / 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x + 10 * scale, y)
	await page.mouse.up()
	await expectHandleCenter(start, 320, 140)
})

test('mover endpoint bars follow the path and show hover and capture states', async ({ page }) => {
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	const graph = mover.getByRole('group', {
		name: 'Dynamic Mover: Mover animation setup and illustration',
	})
	const start = mover.getByRole('group', { name: /start handle/ })
	const target = mover.getByRole('group', { name: /target handle/ })
	const path = mover.getByTestId('mover-path')
	const bars = mover.getByTestId('mover-endpoint')
	await expect(bars).toHaveCount(2)
	await expect(path).toHaveAttribute('marker-end', /^url\(#.+\)$/)

	async function expectArrowOffset(expected: number): Promise<void> {
		const coordinates = await path.evaluate((element) => {
			const line = element as SVGLineElement
			const target = line
				.closest('svg')
				?.querySelector<SVGRectElement>('[aria-label^="target handle"]')
			const matrix = target?.transform.baseVal.consolidate()?.matrix
			if (!target || !matrix) throw new Error('Missing target handle or transform')
			const { x: targetX, y: targetY } = new DOMPoint(
				target.x.baseVal.value + target.width.baseVal.value / 2,
				target.y.baseVal.value + target.height.baseVal.value / 2,
			).matrixTransform(matrix)
			const dx = targetX - line.x1.baseVal.value
			const dy = targetY - line.y1.baseVal.value
			const offsetX = targetX - line.x2.baseVal.value
			const offsetY = targetY - line.y2.baseVal.value
			return {
				distance: Math.hypot(offsetX, offsetY),
				cross: dx * offsetY - dy * offsetX,
				dot: dx * offsetX + dy * offsetY,
			}
		})
		expect(coordinates.distance).toBeCloseTo(expected, 3)
		expect(coordinates.cross).toBeCloseTo(0, 2)
		expect(coordinates.dot).toBeGreaterThan(0)
	}

	async function expectPerpendicular(): Promise<void> {
		const dotProducts = await graph.evaluate((svg) => {
			const path = svg.querySelector<SVGLineElement>('[data-testid="mover-path"]')
			if (!path) throw new Error('Missing mover path')
			const dx = path.x2.baseVal.value - path.x1.baseVal.value
			const dy = path.y2.baseVal.value - path.y1.baseVal.value
			return Array.from(
				svg.querySelectorAll<SVGPathElement>('[data-testid="mover-endpoint"]'),
			).map((bar) => {
				const matrix = bar.getCTM()
				if (!matrix) throw new Error('Missing endpoint transform')
				const a = bar.getPointAtLength(0).matrixTransform(matrix)
				const b = bar.getPointAtLength(20).matrixTransform(matrix)
				return ((b.x - a.x) * dx + (b.y - a.y) * dy) / (20 * Math.hypot(dx, dy))
			})
		})
		expect(dotProducts).toHaveLength(2)
		for (const dotProduct of dotProducts) expect(dotProduct).toBeCloseTo(0, 5)
	}

	await expectPerpendicular()
	await expectArrowOffset(6)
	for (const [index, handle] of [start, target].entries()) {
		const bar = bars.nth(index)
		const defaultColor = index === 0 ? 'purple' : 'olivedrab'
		const highlightColor = index === 0 ? 'pink' : 'lime'
		await expect(bar).toHaveAttribute('fill', defaultColor)
		await expect(bar).toHaveAttribute('stroke', 'none')
		await handle.hover()
		await expect(bar).toHaveAttribute('stroke', highlightColor)
		await page.mouse.down()
		await expect(bar).toHaveAttribute('fill', highlightColor)
		await expect(bar).toHaveAttribute('stroke', 'none')
		await page.mouse.up()
	}
	await expect(start.locator('title')).toHaveText('Start: (X: 10, Z: 10)')
	await expect(target.locator('title')).toHaveText('Target: (X: 0, Z: 32)')
	await expect(graph.locator('text').filter({ hasText: /^(Start|Target)$/ })).toHaveCount(0)

	const box = await target.boundingBox()
	const graphBox = await graph.boundingBox()
	if (!box || !graphBox) throw new Error('Missing mover graph or target')
	const scale = graphBox.width / 600
	const x = box.x + box.width / 2
	const y = box.y + box.height / 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x - 50 * scale, y + 72 * scale)
	await page.mouse.up()
	await expectPerpendicular()
	await expectArrowOffset(6)

	const moved = await target.boundingBox()
	if (!moved) throw new Error('Missing mover target')
	await page.mouse.move(moved.x + moved.width / 2, moved.y + moved.height / 2)
	await page.mouse.down()
	await page.mouse.move(
		moved.x + moved.width / 2 + 50 * scale,
		moved.y + moved.height / 2 - 40 * scale,
	)
	await page.mouse.up()
	await expect(path).not.toHaveAttribute('marker-end')
	await target.focus()
	await page.keyboard.press('ArrowRight')
	await expect(path).toHaveAttribute('marker-end', /^url\(#.+\)$/)
	await expectPerpendicular()
	await expectArrowOffset(2.5)
})

test('mover hides the arrow only when the endpoints are less than one unit apart', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1400, height: 1000 })
	await openIsolatedLogicDemo(page, 'mover')
	const mover = page.getByTestId('mover')
	const graph = mover.getByRole('group', {
		name: 'Dynamic Mover: Mover animation setup and illustration',
	})
	await graph.evaluate((svg) => {
		svg.style.width = '1200px'
		svg.style.height = 'auto'
	})
	const target = mover.getByRole('group', { name: /target handle/ })
	const path = mover.getByTestId('mover-path')
	await target.focus()
	for (let i = 0; i < 22; i++) await page.keyboard.press('ArrowUp')
	for (let i = 0; i < 28; i++) await page.keyboard.press('ArrowDown')
	await expectHandleCenter(target, 310, 140)
	await expect(path).not.toHaveAttribute('marker-end')

	const box = await target.boundingBox()
	if (!box) throw new Error('Missing mover target')
	const x = box.x + box.width / 2 + 30
	const y = box.y + box.height / 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x + 1, y)
	await expectHandleCenter(target, 310.5, 140)
	await expect(path).not.toHaveAttribute('marker-end')
	await page.mouse.move(x + 2, y)
	await expectHandleCenter(target, 311, 140)
	await expect(path).toHaveAttribute('marker-end', /^url\(#.+\)$/)
	await page.mouse.move(x + 3, y)
	await expectHandleCenter(target, 311.5, 140)
	await expect(path).toHaveAttribute('marker-end', /^url\(#.+\)$/)
	await page.mouse.move(x + 2, y + 1)
	await expectHandleCenter(target, 311, 140.5)
	await expect(path).toHaveAttribute('marker-end', /^url\(#.+\)$/)
	await page.mouse.move(x + 1, y + 1)
	await expectHandleCenter(target, 310.5, 140.5)
	await expect(path).not.toHaveAttribute('marker-end')
	await page.mouse.up()
})
