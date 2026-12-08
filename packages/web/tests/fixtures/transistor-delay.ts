import { createApp, h } from 'vue'

import '../../app/assets/css/tailwind.css'
import DelayDemo from '../../app/components/content/Logic/DelayDemo.vue'
import TransistorDemo from '../../app/components/content/Logic/TransistorDemo.vue'

createApp({
	render: () =>
		h('main', [
			h('section', { 'data-testid': 'transistor' }, [h(TransistorDemo)]),
			h('section', { 'data-testid': 'delay' }, [h(DelayDemo)]),
		]),
}).mount('#fixture')
