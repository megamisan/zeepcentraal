import { defineComponent, h } from 'vue'

// Vitest replacement for Nuxt's `#components`, limited to what render components import.
export const UAlert = defineComponent({
	name: 'UAlert',
	setup(_, { slots }) {
		return () => h('div', slots.description?.())
	},
})
