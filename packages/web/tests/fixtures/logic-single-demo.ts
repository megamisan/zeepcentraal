import { type Component, createApp, h } from 'vue'
import '../../app/assets/css/tailwind.css'

const demos: Record<string, () => Promise<{ default: Component }>> = {
	ticker: () => import('../../app/components/content/Logic/TickerDemo.vue'),
	telemetry: () => import('../../app/components/content/Logic/SimpleTelemetryDemo.vue'),
	distance: () => import('../../app/components/content/Logic/DistanceSensorDemo.vue'),
	coordinates: () => import('../../app/components/content/Logic/LogicCoordinateSystems.vue'),
}

const name = new URLSearchParams(location.search).get('demo')
const load = demos[name ?? '']
if (!load) throw new Error(`Unknown logic demo: ${name}`)

const { default: Demo } = await load()
createApp({
	render: () => h('section', { 'data-testid': name }, [h(Demo)]),
}).mount('#fixture')
