import { type Component, createApp, h } from 'vue'
import '../../app/assets/css/tailwind.css'

const demos: Record<string, () => Promise<{ default: Component }>> = {
	ticker: () => import('../../app/components/content/Logic/TickerDemo.vue'),
	telemetry: () => import('../../app/components/content/Logic/SimpleTelemetryDemo.vue'),
	distance: () => import('../../app/components/content/Logic/DistanceSensorDemo.vue'),
	coordinates: () => import('../../app/components/content/Logic/LogicCoordinateSystems.vue'),
	mover: () => import('../../app/components/content/Logic/DynamicMoverDemo.vue'),
	rotator: () => import('../../app/components/content/Logic/DynamicRotatorDemo.vue'),
	force: () => import('../../app/components/content/Logic/ForceGiverDemo.vue'),
	light: () => import('../../app/components/content/Logic/DynamicLightDemo.vue'),
	'gui-input': () => import('../../app/components/content/Logic/GuiWriterInputDemo.vue'),
	'gui-format': () => import('../../app/components/content/Logic/GuiWriterFormatDemo.vue'),
	digitizer: () => import('../../app/components/content/Logic/DigitizerDemo.vue'),
	math: () => import('../../app/components/content/Logic/MathDemo.vue'),
	math3: () => import('../../app/components/content/Logic/Math3Demo.vue'),
	random: () => import('../../app/components/content/Logic/RandomDemo.vue'),
	multiplexer: () => import('../../app/components/content/Logic/MultiplexerDemo.vue'),
	demultiplexer: () => import('../../app/components/content/Logic/DemultiplexerDemo.vue'),
	pulse: () => import('../../app/components/content/Logic/PulseDemo.vue'),
}

const name = new URLSearchParams(location.search).get('demo')
const load = demos[name ?? '']
if (!load) throw new Error(`Unknown logic demo: ${name}`)

const { default: Demo } = await load()
createApp({
	render: () =>
		name === 'pulse'
			? h('div', [
					h('div', { style: 'height: 150vh', 'aria-hidden': 'true' }),
					h('section', { 'data-testid': name }, [h(Demo)]),
				])
			: h('section', { 'data-testid': name }, [h(Demo)]),
}).mount('#fixture')
