import { fileURLToPath } from 'node:url'

import { expect, type Locator, type Page } from '@playwright/test'

import { getBuildAssetsDir } from '../../config/buildAssets'

type SingleDemo =
	| 'ticker'
	| 'telemetry'
	| 'distance'
	| 'coordinates'
	| 'mover'
	| 'rotator'
	| 'force'
	| 'light'
	| 'gui-input'
	| 'gui-format'
	| 'digitizer'
	| 'math'
	| 'math3'
	| 'random'
	| 'multiplexer'
	| 'demultiplexer'
	| 'pulse'

export async function openSingleDemo(page: Page, demo: SingleDemo): Promise<void> {
	const entry = fileURLToPath(
		new URL('../fixtures/logic-single-demo.ts', import.meta.url),
	).replaceAll('\\', '/')
	const alert = fileURLToPath(new URL('../fixtures/logic-alert.ts', import.meta.url)).replaceAll(
		'\\',
		'/',
	)
	const script = `${getBuildAssetsDir(process.env.NUXT_BUILD_REVISION)}@fs/${entry.replace(/^\/+/, '')}`
	const alertScript = `${getBuildAssetsDir(process.env.NUXT_BUILD_REVISION)}@fs/${alert.replace(/^\/+/, '')}`
	await page.route('**/@nuxt/ui/**/runtime/components/Alert.vue*', (route) =>
		route.fulfill({
			contentType: 'application/javascript',
			body: `export { default } from "${alertScript}"`,
		}),
	)
	await page.route('**/__logic-single-fixture?*', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main id="fixture"></main><script type="module" src="${script}"></script></body></html>`,
		}),
	)
	await page.goto(`/__logic-single-fixture?demo=${demo}`)
	await expect(page.locator('#fixture')).toHaveAttribute('data-v-app', '')
}

export async function openIsolatedLogicDemo(page: Page, demo: SingleDemo): Promise<void> {
	await page.clock.install()
	await openSingleDemo(page, demo)
}

// Resizes the viewport until the demo frame offers `width` to its container queries.
export async function resizeLogicFrame(page: Page, width: number): Promise<void> {
	const frame = page.locator('[data-logic-frame]').first()
	const available = () =>
		frame.evaluate((element) => {
			const style = getComputedStyle(element)
			return (
				element.clientWidth -
				Number.parseFloat(style.paddingLeft) -
				Number.parseFloat(style.paddingRight)
			)
		})
	const viewport = page.viewportSize()
	if (!viewport) throw new Error('Missing viewport')
	await page.setViewportSize({
		width: viewport.width + width - (await available()),
		height: viewport.height,
	})
	await expect.poll(available).toBe(width)
}

export function fieldLabel(field: Locator): Locator {
	return field.locator(':scope > :first-child')
}

export function fieldControl(field: Locator): Locator {
	return field.locator(':scope > :last-child')
}

export async function expectJoinedPortFields(ports: Locator): Promise<void> {
	const { seams, corners } = await ports.evaluate((row) => {
		const parts = Array.from(row.querySelectorAll('[data-logic-demo-field]')).flatMap((field) =>
			Array.from(field.children),
		)
		const first = parts[0]
		const last = parts.at(-1)
		if (!first || !last) throw new Error('Missing port fields')
		const px = (value: string) => Number.parseFloat(value)
		const left = getComputedStyle(first)
		const right = getComputedStyle(last)
		return {
			seams: parts.slice(1).map((part, index) => {
				const previous = parts[index] as Element
				return {
					gap: part.getBoundingClientRect().left - previous.getBoundingClientRect().right,
					width:
						px(getComputedStyle(previous).borderRightWidth) +
						px(getComputedStyle(part).borderLeftWidth),
				}
			}),
			// A port row is rounded on its top or bottom edge, depending on its place in the block.
			corners: [
				Math.max(px(left.borderTopLeftRadius), px(left.borderBottomLeftRadius)),
				Math.max(px(right.borderTopRightRadius), px(right.borderBottomRightRadius)),
			],
		}
	})
	expect(seams.length).toBeGreaterThan(0)
	for (const seam of seams) {
		expect(seam.gap).toBeCloseTo(0, 0)
		expect(seam.width).toBeCloseTo(1, 0)
	}
	for (const radius of corners) expect(radius).toBeGreaterThan(0)
}

export async function expectVehicleKeyboardControls(
	page: Page,
	demo: 'telemetry' | 'distance' | 'coordinates',
	name: string,
	rotation: RegExp,
): Promise<Locator> {
	await openSingleDemo(page, demo)
	const graph = page.getByRole('group', { name })
	await graph.scrollIntoViewIfNeeded()
	await expect(graph.getByRole('group', { name: /Vehicle position/ })).toHaveAttribute(
		'tabindex',
		'0',
	)
	await expect(graph.getByRole('slider', { name: rotation })).toHaveAttribute(
		'aria-valuenow',
		'0',
	)
	const instructions = graph.locator('..').getByText(/Keyboard: Tab selects a handle/)
	await expect(instructions).toBeVisible()
	return instructions
}

export async function expectVehicleRotationViews(
	scope: Page | Locator,
	demo: 'Force Giver' | 'Simple Telemetry',
): Promise<void> {
	const pitch = scope.getByRole('group', { name: `${demo}: X rotation view` })
	const roll = scope.getByRole('group', { name: `${demo}: Z rotation view` })
	await expect(pitch.locator('text')).toHaveText('x')
	await expect(pitch.locator('text')).toHaveAttribute('fill', '#FF0000')
	await expect(roll.locator('text')).toHaveText('z')
	await expect(roll.locator('text')).toHaveAttribute('fill', '#4040FF')
	const guideLength = async (view: Locator) =>
		view
			.locator('path[stroke-dasharray]')
			.evaluate((path) => (path as SVGPathElement).getTotalLength())
	expect(await guideLength(pitch)).toBeLessThan(await guideLength(roll))
	const vehicleWidth = async (view: Locator) =>
		view.locator('path[transform]').evaluate((path) => (path as SVGPathElement).getBBox().width)
	expect(await vehicleWidth(pitch)).toBeGreaterThan(await vehicleWidth(roll))
}
