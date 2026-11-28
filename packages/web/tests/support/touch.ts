import type { Page } from '@playwright/test'

export async function swipe(page: Page, x: number, y: number, dx: number, dy: number) {
	const cdp = await page.context().newCDPSession(page)
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
	for (let step = 1; step <= 8; step++) {
		await cdp.send('Input.dispatchTouchEvent', {
			type: 'touchMove',
			touchPoints: [{ x: x + (dx * step) / 8, y: y + (dy * step) / 8 }],
		})
	}
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
	await cdp.detach()
}
