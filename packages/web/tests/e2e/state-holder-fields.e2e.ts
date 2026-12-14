import { fileURLToPath } from 'node:url'

import { expect, type Locator, type Page } from '@playwright/test'

import { getBuildAssetsDir } from '../../config/buildAssets'
import { test } from '../support/browser'
import { fieldControl, fieldLabel, resizeLogicFrame } from '../support/logic-demo'

async function openFields(page: Page) {
	const entry = fileURLToPath(new URL('../fixtures/state-holder-field-demos.ts', import.meta.url))
	const alert = fileURLToPath(new URL('../fixtures/logic-alert.ts', import.meta.url))
	const assets = getBuildAssetsDir(process.env.NUXT_BUILD_REVISION)
	await page.route('**/@nuxt/ui/**/runtime/components/Alert.vue*', (route) =>
		route.fulfill({
			contentType: 'application/javascript',
			body: `export { default } from "${assets}@fs/${alert.replace(/^\/+/, '')}"`,
		}),
	)
	await page.route('**/__state-holder-fields-fixture', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main id="fixture"></main><script type="module" src="${assets}@fs/${entry.replace(/^\/+/, '')}"></script></body></html>`,
		}),
	)
	await page.goto('/__state-holder-fields-fixture')
	await expect(page.locator('#fixture')).toHaveAttribute('data-v-app', '')
}

async function expectSeam(first: Locator, second: Locator, direction: 'horizontal' | 'vertical') {
	await expect
		.poll(async () => {
			const [a, b] = await Promise.all([
				first.evaluate((element, horizontal) => {
					const rect = element.getBoundingClientRect()
					const parts = Array.from(element.children)
					const widths = (horizontal ? parts.slice(-1) : parts).map((part) =>
						horizontal
							? getComputedStyle(part).borderRightWidth
							: getComputedStyle(part).borderBottomWidth,
					)
					return { right: rect.right, bottom: rect.bottom, widths: [...new Set(widths)] }
				}, direction === 'horizontal'),
				second.evaluate((element, horizontal) => {
					const rect = element.getBoundingClientRect()
					const parts = Array.from(element.children)
					const widths = (horizontal ? parts.slice(0, 1) : parts).map((part) =>
						horizontal
							? getComputedStyle(part).borderLeftWidth
							: getComputedStyle(part).borderTopWidth,
					)
					return { left: rect.left, top: rect.top, widths: [...new Set(widths)] }
				}, direction === 'horizontal'),
			])
			const gap = direction === 'horizontal' ? b.left - a.right : b.top - a.bottom
			return [Math.round(gap), a.widths.join(), b.widths.join()]
		})
		.toEqual([0, '1px', '0px'])
}

function field(scope: Locator, name: string) {
	return scope
		.getByText(name, { exact: true })
		.locator('xpath=ancestor::*[@data-logic-demo-field][1]')
}

async function expectRadius(field: Locator, corner: string, value: '0px' | '8px') {
	const part = corner.endsWith('left') ? fieldLabel(field) : fieldControl(field)
	await expect(part).toHaveCSS(`border-${corner}-radius`, value)
}

test('desktop fields keep single borders across rows and columns', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openFields(page)
	const ticker = page.getByTestId('reset-ticker')
	await expectSeam(field(ticker, 'Reset'), field(ticker, 'Current tick'), 'horizontal')
	const timer = page.getByTestId('timer')
	const initial = field(timer, 'Initial')
	const start = field(timer, 'Start')
	const internal = field(timer, 'Internal')
	const end = field(timer, 'End')
	await expectSeam(initial, start, 'horizontal')
	await expectSeam(initial, internal, 'vertical')
	await expectSeam(internal, end, 'horizontal')
	await expectSeam(start, end, 'vertical')
	await expectRadius(initial, 'top-left', '8px')
	await expectRadius(start, 'top-right', '8px')
	await expectRadius(internal, 'bottom-left', '8px')
	await expectRadius(end, 'bottom-right', '8px')
	for (const [demo, first, second] of [
		['memory', 'Input', 'Output'],
		['counter', 'Increment', 'Counter'],
	]) {
		const scope = page.getByTestId(demo)
		await expectSeam(field(scope, first), field(scope, second), 'horizontal')
	}
})

test('ticker switches its joins at the sm breakpoint', async ({ page }) => {
	await openFields(page)
	const ticker = page.getByTestId('reset-ticker')
	const reset = field(ticker, 'Reset')
	const tick = field(ticker, 'Current tick')
	for (const width of [383, 384]) {
		await resizeLogicFrame(page, width)
		if (width < 384) {
			await expectSeam(reset, tick, 'vertical')
			await expectRadius(reset, 'top-right', '8px')
			await expectRadius(tick, 'bottom-left', '8px')
		} else {
			await expectSeam(reset, tick, 'horizontal')
			await expectRadius(reset, 'bottom-left', '8px')
			await expectRadius(tick, 'top-right', '8px')
		}
	}
})

test('narrow ticker and timer retain joined borders and working controls', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 900 })
	await openFields(page)
	const ticker = page.getByTestId('reset-ticker')
	const reset = field(ticker, 'Reset')
	const tick = field(ticker, 'Current tick')
	const resetBox = await reset.boundingBox()
	const tickBox = await tick.boundingBox()
	if (!resetBox || !tickBox) throw new Error('Missing ticker fields')
	expect(tickBox.y).toBeGreaterThan(resetBox.y)
	await expectRadius(reset, 'top-right', '8px')
	await expectRadius(tick, 'top-left', '0px')
	await expect(fieldLabel(tick)).toHaveCSS('border-left-width', '1px')
	await expectSeam(reset, tick, 'vertical')
	await ticker.getByLabel('Reset').fill('1')
	const timer = page.getByTestId('timer')
	await expectSeam(field(timer, 'Initial'), field(timer, 'Internal'), 'vertical')
	await expectSeam(field(timer, 'Start'), field(timer, 'End'), 'vertical')
	await expectSeam(field(timer, 'Initial'), field(timer, 'Start'), 'horizontal')
	await expectSeam(field(timer, 'Internal'), field(timer, 'End'), 'horizontal')
	await expectRadius(field(timer, 'Initial'), 'top-right', '0px')
	await expectRadius(field(timer, 'Start'), 'top-left', '0px')
	await expectRadius(field(timer, 'End'), 'bottom-right', '8px')
	await timer.getByLabel('Initial').fill('4')
	await expect(timer.getByLabel('Initial')).toHaveValue('4')
})

test('memory and counter preserve their joined layouts on a phone', async ({ page }) => {
	await openFields(page)
	// Frame width of the wiki on a 412px phone.
	await resizeLogicFrame(page, 346)
	const memory = page.getByTestId('memory')
	await expectSeam(field(memory, 'Input'), field(memory, 'Output'), 'horizontal')
	await expectSeam(field(memory, 'Input'), field(memory, 'Write'), 'vertical')
	const counter = page.getByTestId('counter')
	await expectSeam(field(counter, 'Increment'), field(counter, 'Counter'), 'horizontal')
	await expectSeam(field(counter, 'Increment'), field(counter, 'Decrement'), 'vertical')
})

test('counter labels end with an ellipsis on a phone', async ({ page }) => {
	await openFields(page)
	await resizeLogicFrame(page, 346)
	const counter = page.getByTestId('counter')
	for (const label of ['Increment', 'Decrement']) {
		const text = counter.locator('[data-logic-demo-field] label > span', { hasText: label })
		await expect(text).toHaveCSS('text-overflow', 'ellipsis')
		expect(await text.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(
			true,
		)
	}
})
