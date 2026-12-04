import { mount, type VueWrapper } from '@vue/test-utils'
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

export async function setSignal(wrapper: VueWrapper, name: string, value: number): Promise<void> {
	const label = wrapper.findAll('label').find((element) => element.text() === name)
	const id = label?.attributes('for')
	if (!id) throw new Error(`Missing input label: ${name}`)
	await wrapper.get(`input[id="${id}"]`).setValue(String(value))
}

export function readSignal(wrapper: VueWrapper, name: string): string {
	const label = wrapper.findAll('span').find((element) => element.text() === name)
	const value = label?.element.nextElementSibling
	if (!value) throw new Error(`Missing output label: ${name}`)
	return value.textContent ?? ''
}
