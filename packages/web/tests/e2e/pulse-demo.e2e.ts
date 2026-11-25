import { expect, type Locator, type Page } from '@playwright/test'
import { test } from '../support/browser'

test.setTimeout(120_000)

async function openPulseDemo(page: Page) {
	await page.goto('/wiki/level-editor/v18-logic/signal-manipulators')
	await page.waitForFunction(() => {
		const root = document.querySelector('#__nuxt') as Element & {
			__vue_app__?: { config: { globalProperties: { $nuxt?: { isHydrating: boolean } } } }
		}
		return root?.__vue_app__?.config.globalProperties.$nuxt?.isHydrating === false
	})
	const demo = page.getByTestId('pulse-demo')
	await page.evaluate(() => window.scrollTo(0, 0))
	await waitForIntersection(demo, false)
	await page.clock.install()
	return demo
}

async function waitForIntersection(element: Locator, visible: boolean) {
	await element.evaluate(
		(target, expected) =>
			new Promise<void>((resolve) => {
				const observer = new IntersectionObserver(([entry]) => {
					if (entry?.isIntersecting === expected) {
						observer.disconnect()
						resolve()
					}
				})
				observer.observe(target)
			}),
		visible,
	)
}

async function pathData(path: Locator) {
	const value = await path.getAttribute('d')
	if (value === null) throw new Error('Missing graph path')
	return value
}

test('records digital output histories at each tick and adapts to the available width', async ({
	page,
}) => {
	const demo = await openPulseDemo(page)
	const rise = demo.getByTestId('pulse-history-rise')
	const input = demo.getByLabel('Input', { exact: true })
	const path = (name: string) =>
		demo.getByTestId(`pulse-history-${name.toLowerCase()}`).locator('path')

	await demo.scrollIntoViewIfNeeded()
	await waitForIntersection(demo, true)
	await expect(demo.locator('svg[data-testid^="pulse-history-"]')).toHaveCount(6)
	await expect(path('Rise')).toHaveAttribute('d', 'M0 20 H10')
	await input.fill('1')
	await page.clock.runFor(500)
	await expect(path('Rise')).toHaveAttribute('d', 'M0 20 H10 V4 H20')
	await expect(path('Anyrise')).toHaveAttribute('d', 'M0 20 H10 V4 H20')
	await expect(path('Increment')).toHaveAttribute('d', 'M0 20 H10 V4 H20')
	await page.clock.runFor(500)
	await input.fill('3')
	await page.clock.runFor(500)
	await expect(path('Rise')).toHaveAttribute('d', 'M0 20 H10 V4 H20 V20 H30 V20 H40')
	await expect(path('Anyrise')).toHaveAttribute('d', 'M0 20 H10 V4 H20 V20 H30 V4 H40')
	await expect(path('Increment')).toHaveAttribute('d', 'M0 20 H10 V4 H20 V20 H30 V20 H40')
	await input.fill('0')
	await page.clock.runFor(500)
	await expect(path('Anyfall')).toHaveAttribute('d', /V4 H50$/)
	await expect(path('Fall')).toHaveAttribute('d', /V20 H50$/)
	await expect(path('Decrement')).toHaveAttribute('d', /V20 H50$/)
	await input.fill('1')
	await page.clock.runFor(500)
	await input.fill('0')
	await page.clock.runFor(500)
	await expect(path('Fall')).toHaveAttribute('d', /V4 H70$/)
	await expect(path('Decrement')).toHaveAttribute('d', /V4 H70$/)
	await input.fill('2')
	await page.clock.runFor(500)
	await input.fill('1')
	await page.clock.runFor(500)
	await expect(path('Fall')).toHaveAttribute('d', /V20 H90$/)
	await expect(path('Decrement')).toHaveAttribute('d', /V4 H90$/)
	await page.clock.runFor(30_000)
	await expect(path('Anyrise')).toHaveAttribute('d', /^M0 20 H10(?: V20 H\d+){59}$/)
	await expect(path('Anyrise')).toHaveAttribute('d', /H600$/)

	await expect(rise).toHaveAttribute('viewBox', '0 0 600 24')
	const row = rise.locator('..')
	await row.evaluate((element) => {
		;(element as HTMLElement).style.width = '400px'
	})
	const wide = await rise.boundingBox()
	await row.evaluate((element) => {
		;(element as HTMLElement).style.width = '250px'
	})
	const narrow = await rise.boundingBox()
	expect(wide?.width).toBeGreaterThan(narrow?.width ?? 0)
	expect(narrow?.height).toBe(wide?.height)
})

test('pauses off screen unless the input is focused and resumes when visible', async ({ page }) => {
	const demo = await openPulseDemo(page)
	const rise = demo.getByTestId('pulse-history-rise')
	const input = demo.getByLabel('Input', { exact: true })
	const path = rise.locator('path')

	await waitForIntersection(demo, false)
	const initial = await pathData(path)
	await page.clock.runFor(2_000)
	await expect(path).toHaveAttribute('d', initial)

	await demo.scrollIntoViewIfNeeded()
	await waitForIntersection(demo, true)
	await page.clock.runFor(500)
	await expect(path).not.toHaveAttribute('d', initial)

	await input.focus()
	await page.evaluate(() => window.scrollTo(0, 0))
	await waitForIntersection(demo, false)
	const focused = await pathData(path)
	await page.clock.runFor(500)
	await expect(path).not.toHaveAttribute('d', focused)

	await input.evaluate((element: HTMLInputElement) => element.blur())
	const paused = await pathData(path)
	await page.clock.runFor(2_000)
	await expect(path).toHaveAttribute('d', paused)
	await demo.scrollIntoViewIfNeeded()
	await waitForIntersection(demo, true)
	await page.clock.runFor(500)
	await expect(path).not.toHaveAttribute('d', paused)
})
