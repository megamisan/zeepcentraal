import { fileURLToPath } from 'node:url'

import { expect, type Locator, type Page } from '@playwright/test'

import { getBuildAssetsDir } from '../../config/buildAssets'
import { test } from '../support/browser'
import { fieldControl, fieldLabel } from '../support/logic-demo'

async function openFields(page: Page) {
	const entry = fileURLToPath(
		new URL('../fixtures/logic-demo-field.ts', import.meta.url),
	).replaceAll('\\', '/')
	const script = `${getBuildAssetsDir(process.env.NUXT_BUILD_REVISION)}@fs/${entry.replace(/^\/+/, '')}`
	await page.route('**/__logic-demo-field', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><main id="fixture"></main><script type="module" src="${script}"></script></body></html>`,
		}),
	)
	await page.goto('/__logic-demo-field')
	await expect(page.locator('#fixture')).toHaveAttribute('data-v-app', '')
}

async function seam(a: Locator, b: Locator, direction: 'horizontal' | 'vertical') {
	const first = direction === 'horizontal' ? fieldControl(a) : a
	const second = direction === 'horizontal' ? fieldLabel(b) : b
	const [one, two] = await Promise.all([first.boundingBox(), second.boundingBox()])
	if (!one || !two) throw new Error('Missing fields')
	if (direction === 'horizontal') {
		expect(two.x).toBeCloseTo(one.x + one.width, 0)
		expect(two.y).toBeCloseTo(one.y, 0)
		await expect(first).toHaveCSS('border-right-width', '1px')
		await expect(second).toHaveCSS('border-left-width', '0px')
	} else {
		expect(two.y).toBeCloseTo(one.y + one.height, 0)
		expect(two.x).toBeCloseTo(one.x, 0)
		for (const part of [fieldLabel(a), fieldControl(a)])
			await expect(part).toHaveCSS('border-bottom-width', '1px')
		for (const part of [fieldLabel(b), fieldControl(b)])
			await expect(part).toHaveCSS('border-top-width', '0px')
	}
}

async function corners(field: Locator, rounded: string[]) {
	for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
		const part = corner.endsWith('left') ? fieldLabel(field) : fieldControl(field)
		await expect(part).toHaveCSS(
			`border-${corner}-radius`,
			rounded.includes(corner) ? '8px' : '0px',
		)
	}
}

test('single, paired and grid fields have joined borders and correct corners', async ({ page }) => {
	await openFields(page)
	const f = (name: string) => page.getByTestId(name)
	await corners(f('single-field'), ['top-left', 'top-right', 'bottom-left', 'bottom-right'])
	await seam(f('pair-a'), f('pair-b'), 'horizontal')
	await corners(f('pair-a'), ['top-left', 'bottom-left'])
	await corners(f('pair-b'), ['top-right', 'bottom-right'])
	for (const shape of ['square', 'three']) {
		await seam(f(`${shape}-a`), f(`${shape}-b`), 'horizontal')
		await seam(f(`${shape}-a`), f(`${shape}-c`), 'vertical')
		await corners(f(`${shape}-a`), ['top-left'])
		await corners(
			f(`${shape}-b`),
			shape === 'square' ? ['top-right'] : ['top-right', 'bottom-right'],
		)
		await corners(
			f(`${shape}-c`),
			shape === 'square' ? ['bottom-left'] : ['bottom-left', 'bottom-right'],
		)
	}
	await seam(f('square-b'), f('square-d'), 'vertical')
	await seam(f('square-c'), f('square-d'), 'horizontal')
	await corners(f('square-d'), ['bottom-right'])
})

test('responsive fields switch joins and corners at the container breakpoint', async ({ page }) => {
	await openFields(page)
	const a = page.getByTestId('responsive-a')
	const b = page.getByTestId('responsive-b')
	const c = page.getByTestId('responsive-c')
	for (const width of [511, 512, 511]) {
		await page.setViewportSize({ width, height: 900 })
		await seam(a, b, 'horizontal')
		await seam(width < 512 ? a : b, c, width < 512 ? 'vertical' : 'horizontal')
		await corners(a, width < 512 ? ['top-left'] : ['top-left', 'bottom-left'])
		await corners(b, width < 512 ? ['top-right', 'bottom-right'] : [])
		await corners(
			c,
			width < 512 ? ['bottom-left', 'bottom-right'] : ['top-right', 'bottom-right'],
		)
	}
})

for (const [breakpoint, threshold] of [
	['md', 448],
	['xl', 576],
] as const) {
	test(`responsive fields switch joins and corners at @${breakpoint}`, async ({ page }) => {
		await openFields(page)
		const a = page.getByTestId(`responsive-${breakpoint}-a`)
		const b = page.getByTestId(`responsive-${breakpoint}-b`)
		const c = page.getByTestId(`responsive-${breakpoint}-c`)
		for (const width of [threshold - 1, threshold, threshold - 1]) {
			await page.setViewportSize({ width, height: 900 })
			const narrow = width < threshold
			await seam(a, b, 'horizontal')
			await seam(narrow ? a : b, c, narrow ? 'vertical' : 'horizontal')
			await corners(a, narrow ? ['top-left'] : ['top-left', 'bottom-left'])
			await corners(b, narrow ? ['top-right', 'bottom-right'] : [])
			await corners(
				c,
				narrow ? ['bottom-left', 'bottom-right'] : ['top-right', 'bottom-right'],
			)
		}
	})
}

test('field corners and joins react to prop changes', async ({ page }) => {
	await openFields(page)
	const field = page.getByTestId('reactive')
	await corners(field, ['top-left'])
	await expect(fieldLabel(field)).toHaveCSS('border-left-width', '1px')
	await expect(fieldLabel(field)).toHaveCSS('border-top-width', '1px')
	await page.getByRole('button', { name: 'Change borders' }).click()
	await corners(field, ['bottom-right'])
	await expect(fieldLabel(field)).toHaveCSS('border-left-width', '0px')
	await expect(fieldLabel(field)).toHaveCSS('border-top-width', '0px')
})

test('default breakpoint switches joins and corners at @sm', async ({ page }) => {
	await openFields(page)
	const a = page.getByTestId('responsive-sm-a')
	const b = page.getByTestId('responsive-sm-b')
	const c = page.getByTestId('responsive-sm-c')
	for (const width of [383, 384, 383]) {
		await page.setViewportSize({ width, height: 900 })
		const narrow = width < 384
		await seam(a, b, 'horizontal')
		await seam(narrow ? a : b, c, narrow ? 'vertical' : 'horizontal')
		await corners(a, narrow ? ['top-left'] : ['top-left', 'bottom-left'])
		await corners(b, narrow ? ['top-right', 'bottom-right'] : [])
		await corners(c, narrow ? ['bottom-left', 'bottom-right'] : ['top-right', 'bottom-right'])
	}
})
