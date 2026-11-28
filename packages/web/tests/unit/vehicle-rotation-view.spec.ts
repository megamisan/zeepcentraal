// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import VehicleRotationView from '../../app/components/utils/logic/VehicleRotationView.vue'

const Vehicle = defineComponent({
	props: { color: String, transform: String },
	setup: (props) => () => h('path', { 'data-testid': 'vehicle', ...props }),
})

describe('vehicle rotation view', () => {
	it('uses the supplied color, vehicle and guide independently of the axis', async () => {
		const view = mount(VehicleRotationView, {
			props: {
				axis: 'custom axis',
				axisColor: 'teal',
				vehicleComponent: Vehicle,
				angle: 30,
				label: 'Rotation view',
				grabbed: false,
				hovered: false,
				focused: false,
			},
		})

		expect(view.get('text').attributes('fill')).toBe('teal')
		expect(view.get('text').text()).toBe('custom axis')
		expect(view.get('[data-testid="vehicle"]').attributes('color')).toBe('purple')
		expect(view.get('[data-testid="vehicle"]').attributes('transform')).toBe('rotate(30)')
		const guide = view.get('path[stroke-dasharray]')
		const fullCirclePath = guide.attributes('d')
		expect(fullCirclePath).toMatch(/Z$/)

		await view.setProps({ axis: 'other axis' })
		expect(view.get('text').text()).toBe('other axis')
		expect(guide.attributes('d')).toBe(fullCirclePath)

		await view.setProps({ axisColor: 'red', halfCircle: true, grabbed: true })
		expect(view.get('text').attributes('fill')).toBe('red')
		expect(view.get('[data-testid="vehicle"]').attributes('color')).toBe('pink')
		expect(view.get('path[stroke-dasharray]').element).toBe(guide.element)
		expect(guide.attributes('d')).not.toBe(fullCirclePath)
		await view.setProps({ halfCircle: false })
		expect(guide.attributes('d')).toBe(fullCirclePath)
		view.unmount()
	})
})
