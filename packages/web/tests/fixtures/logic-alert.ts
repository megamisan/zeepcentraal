import { defineComponent, h } from 'vue'

export default defineComponent({
	inheritAttrs: false,
	setup(_props, { attrs, slots }) {
		return () => h('div', attrs, slots.description?.())
	},
})
