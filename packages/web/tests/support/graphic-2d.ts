import { fileURLToPath } from 'node:url'

import { expect, type Page } from '@playwright/test'

import { getBuildAssetsDir } from '../../config/buildAssets'
export async function openGraphicFixture(page: Page) {
	const entry = fileURLToPath(new URL('../fixtures/graphic-2d.ts', import.meta.url)).replaceAll(
		'\\',
		'/',
	)
	const script = `${getBuildAssetsDir(process.env.NUXT_BUILD_REVISION)}@fs/${entry.replace(/^\/+/, '')}`
	await page.route('**/__graphic-2d-fixture', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: `<!doctype html><html><body><main id="fixture"></main><script type="module" src="${script}"></script></body></html>`,
		}),
	)
	await page.goto('/__graphic-2d-fixture')
	await expect(page.getByTestId('default')).toBeVisible()
}
