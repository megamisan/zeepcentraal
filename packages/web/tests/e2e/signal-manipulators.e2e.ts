import { expect } from '@playwright/test'

import { test } from '../support/browser'
import { fieldControl, fieldLabel, openSingleDemo, resizeLogicFrame } from '../support/logic-demo'

for (const name of ['multiplexer', 'demultiplexer'] as const) {
	test(`${name} masks narrow content and routes signals after resizing`, async ({ page }) => {
		await page.setViewportSize({ width: 800, height: 900 })
		await openSingleDemo(page, name)
		const demo = page.getByTestId(`${name}-demo`)
		const mask = demo.locator('.logic-screen-mask')
		const content = demo.locator('.logic-screen-frame > div').first()

		await resizeLogicFrame(page, 575)
		await expect(mask).toBeVisible()
		await expect(mask).toContainText('This demo needs more space.')
		await expect(content).toHaveAttribute('inert', '')
		await expect(content.locator(':scope > div')).toHaveCSS('overflow-x', 'clip')

		await resizeLogicFrame(page, 576)
		await expect(mask).toBeHidden()
		await expect(content).not.toHaveAttribute('inert')
		await demo
			.getByLabel(name === 'multiplexer' ? 'Input 2' : 'Input', { exact: true })
			.fill('42')
		await demo.getByLabel('Selector', { exact: true }).fill(name === 'multiplexer' ? '2' : '3')
		const output = name === 'multiplexer' ? 'Output' : 'Output 3'
		await expect(
			demo.locator('[data-logic-demo-field]').filter({ hasText: output }).last(),
		).toContainText('42')
	})
}

test('pulse introduction stays outside its small-screen mask', async ({ page }) => {
	await page.setViewportSize({ width: 412, height: 800 })
	await openSingleDemo(page, 'pulse')
	const frame = page.getByTestId('pulse-demo')
	const intro = frame.getByText('In this demo, each tick lasts 0.5 seconds.', { exact: false })
	const mask = frame.locator('.logic-screen-mask')
	await expect(intro).toBeVisible()
	await expect(mask).toBeVisible()
	await expect(mask).toContainText('This demo needs more space.')
	expect(
		await intro.evaluate((element) => element.closest('[inert], [aria-hidden="true"]')),
	).toBeNull()
	const [introBox, maskBox] = await Promise.all([intro.boundingBox(), mask.boundingBox()])
	if (!introBox || !maskBox) throw new Error('Missing Pulse layout')
	expect(maskBox.y).toBeGreaterThanOrEqual(introBox.y + introBox.height - 1)
	await expect(frame.locator('[inert]')).toHaveCount(1)
})

test('random fields switch layout at the sm breakpoint', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 900 })
	await openSingleDemo(page, 'random')
	const trigger = page.getByLabel('Trigger', { exact: true }).locator('..')
	const result = page.getByText('Result', { exact: true }).locator('..')
	await resizeLogicFrame(page, 383)
	const narrowTrigger = await trigger.boundingBox()
	const narrowResult = await result.boundingBox()
	if (!narrowTrigger || !narrowResult) throw new Error('Missing Random fields')
	expect(narrowResult.y).toBeGreaterThan(narrowTrigger.y)
	await expect(fieldLabel(result)).toHaveCSS('border-left-width', '1px')
	await expect(fieldLabel(result)).toHaveCSS('border-top-width', '0px')
	await expect(fieldControl(result)).toHaveCSS('border-top-right-radius', '0px')
	await expect(fieldLabel(result)).toHaveCSS('border-bottom-left-radius', '8px')
	await resizeLogicFrame(page, 384)
	const wideTrigger = await trigger.boundingBox()
	const wideResult = await result.boundingBox()
	if (!wideTrigger || !wideResult) throw new Error('Missing Random fields')
	expect(wideResult.y).toBe(wideTrigger.y)
	await expect(fieldLabel(result)).toHaveCSS('border-left-width', '0px')
	await expect(fieldLabel(result)).toHaveCSS('border-top-width', '1px')
	await expect(fieldControl(result)).toHaveCSS('border-top-right-radius', '8px')
	await expect(fieldLabel(result)).toHaveCSS('border-bottom-left-radius', '0px')
})
