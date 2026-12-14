import { createApp, h } from 'vue'

import '../../app/assets/css/tailwind.css'
import CounterDemo from '../../app/components/content/Logic/CounterDemo.vue'
import MemoryDemo from '../../app/components/content/Logic/MemoryDemo.vue'
import ResetTickerDemo from '../../app/components/content/Logic/ResetTickerDemo.vue'
import TimerDemo from '../../app/components/content/Logic/TimerDemo.vue'

createApp({
	setup() {
		return () =>
			h('main', [
				h('section', { 'data-testid': 'reset-ticker' }, [h(ResetTickerDemo)]),
				h('section', { 'data-testid': 'timer' }, [h(TimerDemo)]),
				h('section', { 'data-testid': 'memory' }, [h(MemoryDemo)]),
				h('section', { 'data-testid': 'counter' }, [h(CounterDemo)]),
			])
	},
}).mount('#fixture')
