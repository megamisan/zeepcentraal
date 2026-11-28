import { expect, type Page, test as base } from '@playwright/test'

export async function waitForNuxtHydration(page: Page): Promise<void> {
	await page.waitForFunction(() => {
		const root = document.querySelector('#__nuxt') as Element & {
			__vue_app__?: { config: { globalProperties: { $nuxt?: { isHydrating: boolean } } } }
		}
		return root?.__vue_app__?.config.globalProperties.$nuxt?.isHydrating === false
	})
}

export const test = base.extend<{ runtimeErrors: undefined }>({
	runtimeErrors: [
		async ({ page }, use) => {
			const errors: string[] = []
			await page.route('https://ko-fi.com/**', (route) =>
				route.fulfill({ contentType: 'text/html', body: '<p>Fixture embed</p>' }),
			)
			await page.route('https://challenges.cloudflare.com/turnstile/**', (route) =>
				route.fulfill({
					contentType: 'application/javascript',
					body: "window.turnstile = { render() { return 'fixture' }, remove() {}, reset() {} }",
				}),
			)
			page.on('pageerror', (error) => errors.push(error.message))
			page.on('console', (message) => {
				if (
					/hydration.*mismatch|^(?:TypeError|ReferenceError|SyntaxError):/i.test(
						message.text(),
					)
				)
					errors.push(message.text())
			})
			await use(undefined)
			expect(errors, 'Browser runtime errors and hydration mismatches').toEqual([])
		},
		{ auto: true },
	],
})
