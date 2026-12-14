import { fileURLToPath } from 'node:url'

import { expect, type Locator, type Page } from '@playwright/test'

import { getBuildAssetsDir } from '../../config/buildAssets'
import { test } from '../support/browser'
import { fieldControl, fieldLabel } from '../support/logic-demo'

async function openDemos(page: Page) {
	const entry = fileURLToPath(new URL('../fixtures/transistor-delay-latch.ts', import.meta.url))
	const alert = fileURLToPath(new URL('../fixtures/logic-alert.ts', import.meta.url))
	const assets = getBuildAssetsDir(process.env.NUXT_BUILD_REVISION)
	await page.route('**/@nuxt/ui/**/runtime/components/Alert.vue*', (route) =>
		route.fulfill({
			contentType: 'application/javascript',
			body: `export { default } from "${assets}@fs/${alert.replace(/^\/+/, '')}"`,
		}),
	)
	await page.route('**/__transistor-delay-latch', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main id="fixture"></main><script type="module" src="${assets}@fs/${entry.replace(/^\/+/, '')}"></script></body></html>`,
		}),
	)
	await page.goto('/__transistor-delay-latch')
	await expect(page.locator('#fixture')).toHaveAttribute('data-v-app', '')
}

function field(demo: Locator, label: string) {
	return demo.getByText(label, { exact: true }).locator('..')
}

async function expectSeam(first: Locator, second: Locator, side: 'horizontal' | 'vertical') {
	const horizontal = side === 'horizontal'
	await expect
		.poll(async () => {
			const [a, b] = await Promise.all([
				first.evaluate((element, horizontal) => {
					const rect = element.getBoundingClientRect()
					const parts = Array.from(element.children)
					const widths = (horizontal ? parts.slice(-1) : parts).map(
						(part) =>
							getComputedStyle(part)[
								horizontal ? 'borderRightWidth' : 'borderBottomWidth'
							],
					)
					return { right: rect.right, bottom: rect.bottom, widths: [...new Set(widths)] }
				}, horizontal),
				second.evaluate((element, horizontal) => {
					const rect = element.getBoundingClientRect()
					const parts = Array.from(element.children)
					const widths = (horizontal ? parts.slice(0, 1) : parts).map(
						(part) =>
							getComputedStyle(part)[
								horizontal ? 'borderLeftWidth' : 'borderTopWidth'
							],
					)
					return { left: rect.left, top: rect.top, widths: [...new Set(widths)] }
				}, horizontal),
			])
			const gap = horizontal ? b.left - a.right : b.top - a.bottom
			return [Math.round(gap), a.widths.join(), b.widths.join()]
		})
		.toEqual([0, '1px', '0px'])
}

async function expectRadius(field: Locator, corner: string, value: '0px' | '8px') {
	const part = corner.endsWith('left') ? fieldLabel(field) : fieldControl(field)
	await expect(part).toHaveCSS(`border-${corner}-radius`, value)
}

test('desktop ports retain contiguous borders and corner shapes', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openDemos(page)
	const transistor = page.getByTestId('transistor')
	const source = field(transistor, 'Source')
	const gate = field(transistor, 'Gate')
	const drain = field(transistor, 'Drain')
	await expectSeam(source, gate, 'vertical')
	await expectSeam(source, drain, 'horizontal')
	await expectRadius(source, 'top-left', '8px')
	await expectRadius(source, 'top-right', '0px')
	await expectRadius(gate, 'bottom-left', '8px')
	await expectRadius(drain, 'top-right', '8px')
	const sourceLabel = transistor.getByText('Source', { exact: true })
	await expect(sourceLabel).toHaveCSS('width', '60px')
	expect(
		await sourceLabel.evaluate((element) => {
			const range = document.createRange()
			range.selectNodeContents(element)
			return range.getBoundingClientRect().right <= element.getBoundingClientRect().right
		}),
	).toBe(true)
	for (const name of ['delay', 'latch']) {
		const demo = page.getByTestId(name)
		await expectSeam(field(demo, 'Input'), field(demo, 'Output'), 'horizontal')
		await expectRadius(field(demo, 'Input'), 'top-left', '8px')
		await expectRadius(field(demo, 'Output'), 'top-right', '8px')
	}
	await page.setViewportSize({ width: 360, height: 900 })
	await expect(fieldLabel(drain)).toHaveCSS('border-left-width', '0px')
	await expectRadius(drain, 'top-left', '0px')
	await page.setViewportSize({ width: 1440, height: 900 })
	await expect(fieldLabel(drain)).toHaveCSS('border-left-width', '0px')
})

test('narrow ports stay joined and retain behavior', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 900 })
	await page.clock.install()
	await openDemos(page)
	const transistor = page.getByTestId('transistor')
	const source = field(transistor, 'Source')
	const drain = field(transistor, 'Drain')
	for (const [demo, left, right] of [
		[transistor, 'Source', 'Drain'],
		[page.getByTestId('delay'), 'Input', 'Output'],
		[page.getByTestId('latch'), 'Input', 'Output'],
	] as const) {
		const first = field(demo, left)
		const second = field(demo, right)
		const firstBox = await first.boundingBox()
		const secondBox = await second.boundingBox()
		if (!firstBox || !secondBox) throw new Error('Missing fields')
		expect(secondBox.y).toBe(firstBox.y)
		expect(secondBox.x + secondBox.width).toBeLessThanOrEqual(360)
		await expectSeam(first, second, 'horizontal')
		await expectRadius(second, 'top-left', '0px')
	}
	await expectSeam(source, field(transistor, 'Gate'), 'vertical')
	await transistor.getByLabel('Source').fill('-42')
	await transistor.getByLabel('Gate').fill('1')
	await expect(drain.locator('span').last()).toHaveText('-42')
	const latch = page.getByTestId('latch')
	await latch.getByLabel('Input').fill('1')
	await expect(field(latch, 'Output').locator('span').last()).toHaveText('1')
	const delay = page.getByTestId('delay')
	await delay.getByLabel('Input').fill('17')
	await page.clock.runFor(5500)
	await expect(field(delay, 'Output').locator('span').last()).toHaveText('17')
})
