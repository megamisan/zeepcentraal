import { expect } from '@playwright/test'

import { test, waitForNuxtHydration } from '../support/browser'
import { openSingleDemo } from '../support/logic-demo'

test('wiki hydrates the Pulse demonstration', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto('/wiki/level-editor/v18-logic/signal-manipulators')
	await waitForNuxtHydration(page)
	const pulse = page.getByTestId('pulse-demo')
	await pulse.scrollIntoViewIfNeeded()
	await pulse.getByLabel('Input', { exact: true }).fill('1')
	await expect(pulse.getByTestId('pulse-history-rise').locator('path')).toHaveAttribute(
		'd',
		/V4 H\d+/,
	)
})

test('multiplexer fields remain joined and route values after hydration', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto('/wiki/level-editor/v18-logic/signal-manipulators')
	await waitForNuxtHydration(page)
	const mux = page.getByTestId('multiplexer-demo')
	await mux.getByLabel('Input 2', { exact: true }).fill('42')
	await mux.getByLabel('Selector', { exact: true }).fill('2')
	await expect(
		mux.locator('[data-logic-demo-field]').filter({ hasText: 'Output' }),
	).toContainText('42')
	const demux = page.getByTestId('demultiplexer-demo')
	await demux.getByLabel('Input', { exact: true }).fill('37')
	await demux.getByLabel('Selector', { exact: true }).fill('3')
	await expect(
		demux.locator('[data-logic-demo-field]').filter({ hasText: 'Output 3' }),
	).toContainText('37')
	for (const [demo, label] of [
		[mux, 'Input'],
		[demux, 'Output'],
	] as const) {
		const fields = demo
			.locator('[data-logic-demo-field]')
			.filter({ hasText: new RegExp(`${label} [1-4]`) })
		await expect(fields).toHaveCount(4)
		await expect
			.poll(() =>
				fields.evaluateAll((elements) =>
					elements.slice(1).every((field, index) => {
						const previous = elements[index]
						if (!previous) return false
						return (
							Math.abs(
								field.getBoundingClientRect().top -
									previous.getBoundingClientRect().bottom,
							) < 1 &&
							Array.from(field.children).every(
								(part, position) =>
									Number.parseFloat(getComputedStyle(part).borderTopWidth) +
										Number.parseFloat(
											getComputedStyle(previous.children[position]!)
												.borderBottomWidth,
										) ===
									1,
							)
						)
					}),
				),
			)
			.toBe(true)
	}
})

test('multiplexer content is clipped horizontally with and without its mask', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto('/wiki/level-editor/v18-logic/signal-manipulators')
	await waitForNuxtHydration(page)

	for (const name of ['multiplexer', 'demultiplexer']) {
		const demo = page.getByTestId(`${name}-demo`)
		const frame = demo.locator('.logic-screen-frame')
		const content = frame.locator(':scope > div').first()
		const inner = content.locator(':scope > div')
		const mask = frame.locator('.logic-screen-mask')
		const setContentWidth = async (width: number) =>
			demo.evaluate((element, requestedWidth) => {
				const style = getComputedStyle(element)
				const extra =
					parseFloat(style.paddingLeft) +
					parseFloat(style.paddingRight) +
					parseFloat(style.borderLeftWidth) +
					parseFloat(style.borderRightWidth)
				element.style.width = `${requestedWidth + extra}px`
			}, width)

		await setContentWidth(500)
		await demo.scrollIntoViewIfNeeded()
		await expect(mask).toBeVisible()
		await expect(content).toHaveAttribute('inert', '')
		await expect(inner).toHaveCSS('overflow-x', 'clip')
		await expect(inner).toHaveCSS('overflow-y', 'visible')
		const clipping = await demo.evaluate((element) => {
			const frame = element.querySelector<HTMLElement>('.logic-screen-frame')
			const content = frame?.firstElementChild
			const inner = content?.firstElementChild
			const mask = frame?.querySelector<HTMLElement>('.logic-screen-mask')
			const fields = frame?.querySelectorAll('[data-logic-demo-field]')
			const field = fields?.[fields.length - 1]
			if (!frame || !content || !(inner instanceof HTMLElement) || !mask || !field) {
				throw new Error('Missing demo elements')
			}
			const frameBox = frame.getBoundingClientRect()
			const fieldBox = field.getBoundingClientRect()
			const x = frameBox.right + 5
			const y = fieldBox.top + fieldBox.height / 2
			const pointIsInField = x > fieldBox.left && x < fieldBox.right
			mask.style.pointerEvents = 'none'
			content.removeAttribute('inert')
			const hit = document.elementFromPoint(x, y)
			inner.style.overflowX = 'visible'
			const unclippedHit = document.elementFromPoint(x, y)
			inner.style.removeProperty('overflow-x')
			content.setAttribute('inert', '')
			mask.style.removeProperty('pointer-events')
			return {
				pointIsInField,
				fieldIsHit: hit !== null && field.contains(hit),
				unclippedFieldIsHit: unclippedHit !== null && field.contains(unclippedHit),
			}
		})
		expect(clipping.pointIsInField).toBe(true)
		expect(clipping.fieldIsHit).toBe(false)
		expect(clipping.unclippedFieldIsHit).toBe(true)

		await setContentWidth(575)
		await expect(mask).toBeVisible()
		await expect(inner).toHaveCSS('overflow-x', 'clip')
		expect(
			await content.evaluate((element) => element.scrollWidth - element.clientWidth),
		).toBeLessThanOrEqual(1)
		await setContentWidth(576)
		await expect(mask).toBeHidden()
		await expect(content).not.toHaveAttribute('inert')
		await expect(inner).toHaveCSS('overflow-x', 'clip')
		expect(
			await content.evaluate((element) => element.scrollWidth - element.clientWidth),
		).toBeLessThanOrEqual(1)
		const input = demo.getByLabel(name === 'multiplexer' ? 'Input 1' : 'Input', {
			exact: true,
		})
		await input.fill('42')
		await expect(input).toHaveValue('42')
	}
})

test('wide demonstrations are masked below the xl container breakpoint', async ({
	page,
	context,
	baseURL,
}) => {
	test.setTimeout(120_000)
	if (!baseURL) throw new Error('Missing test base URL')
	await context.addCookies([{ name: 'sidebar-open', value: 'false', url: baseURL }])
	for (const width of [412, 767, 768, 1200]) {
		await page.setViewportSize({ width, height: 900 })
		await page.goto('/wiki/level-editor/v18-logic/signal-manipulators')
		await waitForNuxtHydration(page)
		for (const name of ['multiplexer', 'demultiplexer', 'pulse']) {
			const demo = page.getByTestId(`${name}-demo`)
			const message = demo.getByText('This demo needs more space.', { exact: false })
			const contents = demo.locator('.logic-screen-frame > div').first()
			const available = await demo.evaluate((element) => {
				const style = getComputedStyle(element)
				return (
					element.getBoundingClientRect().width -
						parseFloat(style.paddingLeft) -
						parseFloat(style.paddingRight) -
						parseFloat(style.borderLeftWidth) -
						parseFloat(style.borderRightWidth) >=
					576
				)
			})
			if (available) {
				await expect(message).toBeHidden()
				await expect(contents).toBeVisible()
				await expect(contents).not.toHaveAttribute('inert')
				expect(
					await contents.evaluate((element) => element.scrollWidth - element.clientWidth),
				).toBeLessThanOrEqual(1)
			} else {
				await expect(message).toBeVisible()
				await expect(contents).toBeVisible()
				await expect(contents).toHaveAttribute('inert')
				await expect(contents).toHaveAttribute('aria-hidden', 'true')
			}
		}
	}
})

test('screen mask interaction state follows an ancestor being hidden and shown', async ({
	page,
}) => {
	await page.setViewportSize({ width: 412, height: 800 })
	await openSingleDemo(page, 'pulse')
	const frame = page.getByTestId('pulse-demo')
	const content = frame.locator('.logic-screen-frame > div').first()
	const mask = frame.locator('.logic-screen-mask')
	await expect(mask).toBeVisible()
	await expect(content).toHaveAttribute('inert', '')

	await frame.evaluate((element) => {
		element.style.display = 'none'
	})
	await expect(content).not.toHaveAttribute('inert')

	await frame.evaluate((element) => {
		element.style.removeProperty('display')
	})
	await expect(mask).toBeVisible()
	await expect(content).toHaveAttribute('inert', '')
})
