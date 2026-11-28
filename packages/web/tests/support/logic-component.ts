import { mount } from '@vue/test-utils'
import { type Component, defineComponent, h } from 'vue'

const AlertStub = defineComponent({
	setup(_, { slots }) {
		return () => h('div', slots.description?.())
	},
})

export function mountLogicComponent(
	component: Component,
	props: Record<string, unknown> = {},
	stubs: Record<string, boolean> = {},
) {
	return mount(component, { props, global: { stubs: { UAlert: AlertStub, ...stubs } } })
}
