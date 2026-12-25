<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef, useId, useTemplateRef } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import { type HandleState, placeOnCircle, type Size, useHandleStateRef } from '~/utils/graphic2d.ts'
import { AnimatedRotatePointerCaptureHandler } from '~/utils/svgPointerCapture.ts'
import { useDynamicColors } from '~/utils/vehicleGraphics.ts'

type HandleType = 'r'

const graphSize: Size = { w: 300, h: 300 },
	pointGradient = useId(),
	spotGradient = useId(),
	ids = {
		intensity: useId(),
		red: useId(),
		green: useId(),
		blue: useId(),
		range: useId(),
		cone: useId(),
	},
	inputs = reactive({
		intensity: 1000,
		red: 254,
		green: 240,
		blue: 138,
		range: 100000,
		cone: 9000,
	}),
	angle = shallowRef(180),
	rotation: HandleType = 'r',
	handleState = reactive<HandleState<HandleType>>({
		grab: undefined,
		hover: undefined,
		focus: undefined,
	}),
	handleStateRefs = useHandleStateRef<HandleType>(handleState),
	spotHandle = useTemplateRef<SVGRectElement>('spotHandle'),
	spotZero = useTemplateRef<SVGRectElement>('spotZero'),
	graphs = useTemplateRef<HTMLDivElement>('graphs'),
	graphsId = useId(),
	activeGraph = ref(0),
	radius = computed(() => Math.max(0, inputs.range) / 500),
	handleRadius = 104,
	conePath = computed(() => {
		const halfAngle = ((90 - Math.max(1, Math.min(179, inputs.cone / 100)) / 2) * Math.PI) / 180
		const range = radius.value
		const x = range * Math.cos(halfAngle)
		const y = range * Math.sin(halfAngle)
		return `M0 0L${-x} ${-y}A${range} ${range} 0 0 1 ${x} ${-y}Z`
	}),
	color = computed(() => {
		const channel = (value: number): number => Math.max(0, Math.min(255, value))
		return `rgb(${channel(inputs.red)}, ${channel(inputs.green)}, ${channel(inputs.blue)})`
	}),
	opacity = computed(() => Math.min(1, (Math.max(0, inputs.intensity) * 0.85) / 1000)),
	rotateHandlePosition = computed(() =>
		placeOnCircle(handleRadius, 90 - angle.value, {
			x: graphSize.w / 2,
			y: graphSize.h / 2,
		}),
	)

function showGraph(index: number) {
	const element = graphs.value
	if (!element) return
	element.scrollTo({ left: index * element.clientWidth })
}

function updateActiveGraph() {
	const element = graphs.value
	if (element?.clientWidth) {
		activeGraph.value = Math.max(
			0,
			Math.min(1, Math.round(element.scrollLeft / element.clientWidth)),
		)
	}
}

class SpotlightPointerHandler extends AnimatedRotatePointerCaptureHandler<HandleType> {
	constructor(handle: Element, zero: Element) {
		super(handle, zero, {
			keyboard: {
				label: 'Spotlight orientation',
				step: 1,
				slider: { min: 0, max: 360, value: angle },
			},
			value: rotation,
			...handleStateRefs,
			aRef: angle,
			aOffset: 90,
		})
	}
}

onMounted(() => {
	if (!spotHandle.value || !spotZero.value)
		throw new Error('Broken template, missing spotlight handle or origin')
	new SpotlightPointerHandler(spotHandle.value, spotZero.value)
})
</script>

<template>
	<LogicDemoFrame>
		<p class="text-muted mb-3">
			Compare the shapes of a point light and a spotlight. Drag the spotlight handle to rotate
			it. Ports are shown directly, without separate block-property fallbacks. The gradient
			and capped brightness illustrate attenuation, not the game's exact lighting.
		</p>
		<div class="flex flex-col gap-2" data-testid="light-ports">
			<div data-testid="light-intensity">
				<LogicDemoField
					:for="ids.intensity"
					label="I"
					:corners="['top-left', 'bottom-left', 'top-right', 'bottom-right']"
					control-class="w-28"
					v-slot="{ controlClass }"
				>
					<IntegerInput
						:id="ids.intensity"
						v-model="inputs.intensity"
						:fast-step="100"
						:class="controlClass"
					/>
				</LogicDemoField>
			</div>
			<div class="inline-flex max-w-full items-start" data-testid="light-color">
				<LogicDemoField
					:for="ids.red"
					label="R"
					:corners="['top-left', 'bottom-left']"
					control-class="w-16"
					v-slot="{ controlClass }"
				>
					<IntegerInput
						:id="ids.red"
						v-model="inputs.red"
						:min="0"
						:max="255"
						:class="controlClass"
					/>
				</LogicDemoField>
				<LogicDemoField
					:for="ids.green"
					label="G"
					:join="['left']"
					control-class="w-16"
					v-slot="{ controlClass }"
				>
					<IntegerInput
						:id="ids.green"
						v-model="inputs.green"
						:min="0"
						:max="255"
						:class="controlClass"
					/>
				</LogicDemoField>
				<LogicDemoField
					:for="ids.blue"
					label="B"
					:corners="['top-right', 'bottom-right']"
					:join="['left']"
					control-class="w-16"
					v-slot="{ controlClass }"
				>
					<IntegerInput
						:id="ids.blue"
						v-model="inputs.blue"
						:min="0"
						:max="255"
						:class="controlClass"
					/>
				</LogicDemoField>
			</div>
			<div class="inline-flex max-w-full items-start" data-testid="light-shape">
				<LogicDemoField
					:for="ids.range"
					label="S"
					:corners="['top-left', 'bottom-left']"
					control-class="w-28"
					v-slot="{ controlClass }"
				>
					<IntegerInput
						:id="ids.range"
						v-model="inputs.range"
						:fast-step="100"
						:class="controlClass"
					/>
				</LogicDemoField>
				<LogicDemoField
					:for="ids.cone"
					label="A"
					:corners="['top-right', 'bottom-right']"
					:join="['left']"
					control-class="w-28"
					v-slot="{ controlClass }"
				>
					<IntegerInput
						:id="ids.cone"
						v-model="inputs.cone"
						:min="100"
						:max="17900"
						:fast-step="100"
						clamp-on-blur
						:class="controlClass"
					/>
				</LogicDemoField>
			</div>
		</div>
		<div class="@container/light mt-3">
			<div
				:id="graphsId"
				ref="graphs"
				class="flex overflow-x-auto snap-x snap-mandatory scroll-smooth motion-reduce:scroll-auto @min-[600px]/light:overflow-visible"
				role="region"
				aria-label="Light graphs"
				tabindex="0"
				@scroll="updateActiveGraph"
			>
				<div class="w-full shrink-0 snap-center @min-[600px]/light:w-1/2">
					<p class="font-bold text-center">Point</p>
					<svg
						:width="graphSize.w"
						:height="graphSize.h"
						:viewBox="`0 0 ${graphSize.w} ${graphSize.h}`"
						class="mx-auto block w-full max-w-[300px] h-auto overflow-hidden"
						aria-hidden="true"
					>
						<defs>
							<radialGradient
								:id="pointGradient"
								gradientUnits="userSpaceOnUse"
								cx="0"
								cy="0"
								:r="radius || 1"
							>
								<stop offset="0" :stop-color="color" :stop-opacity="opacity" />
								<stop offset="1" :stop-color="color" stop-opacity="0" />
							</radialGradient>
						</defs>
						<g :transform="`translate(${graphSize.w / 2} ${graphSize.h / 2})`">
							<circle
								v-if="radius > 0 && opacity > 0"
								cx="0"
								cy="0"
								:r="radius"
								:fill="`url(#${pointGradient})`"
								data-testid="point-light-shape"
							/>
							<circle cx="0" cy="0" r="4" fill="currentColor" />
						</g>
					</svg>
				</div>
				<div class="w-full shrink-0 snap-center @min-[600px]/light:w-1/2">
					<p class="font-bold text-center">Spotlight</p>
					<!-- biome-ignore lint/a11y/useSemanticElements: SVG groups cannot use fieldset. -->
					<svg
						:width="graphSize.w"
						:height="graphSize.h"
						:viewBox="`0 0 ${graphSize.w} ${graphSize.h}`"
						class="pointer-events-none mx-auto block w-full max-w-[300px] h-auto overflow-hidden"
						role="group"
						aria-label="Dynamic Light: Spotlight"
					>
						<defs>
							<radialGradient
								:id="spotGradient"
								gradientUnits="userSpaceOnUse"
								cx="0"
								cy="0"
								:r="radius || 1"
							>
								<stop offset="0" :stop-color="color" :stop-opacity="opacity" />
								<stop offset="1" :stop-color="color" stop-opacity="0" />
							</radialGradient>
						</defs>
						<g
							:transform="`translate(${graphSize.w / 2} ${graphSize.h / 2}) rotate(${angle})`"
						>
							<rect ref="spotZero" />
							<path
								v-if="radius > 0 && opacity > 0"
								:d="conePath"
								:fill="`url(#${spotGradient})`"
								data-testid="spot-light-shape"
							/>
							<path
								:d="`M0 0V${-handleRadius}`"
								stroke="currentColor"
								stroke-dasharray="4 4"
								:style="handleState.grab === rotation ? 'filter: invert()' : ''"
							/>
							<circle cx="0" cy="0" r="4" fill="currentColor" />
							<circle
								cx="0"
								:cy="-handleRadius"
								r="7"
								stroke-width="3"
								:stroke="
									handleState.focus === rotation && !handleState.grab
										? 'orange'
										: 'lightgray'
								"
								:fill="
									handleState.hover === rotation && !handleState.grab
										? 'white'
										: 'none'
								"
							/>
						</g>
						<rect
							x="-7"
							y="-7"
							width="14"
							height="14"
							fill="transparent"
							ref="spotHandle"
							:transform="`translate(${rotateHandlePosition.x} ${rotateHandlePosition.y})`"
							:class="handleState.grab === rotation ? 'cursor-grab' : 'cursor-move'"
							class="pointer-events-auto focus:outline-none focus-visible:outline-none"
						/>
					</svg>
				</div>
			</div>
			<div
				class="flex justify-center @min-[600px]/light:hidden"
				role="group"
				aria-label="Select light graph"
			>
				<button
					v-for="(label, index) in ['Point', 'Spotlight']"
					:key="label"
					type="button"
					class="flex size-10 items-center justify-center"
					:aria-label="label"
					:aria-controls="graphsId"
					:aria-pressed="activeGraph === index"
					@click="showGraph(index)"
				>
					<span
						class="size-2.5 rounded-full border border-primary"
						:class="activeGraph === index ? 'bg-primary' : 'bg-transparent'"
					/>
				</button>
			</div>
		</div>
		<p class="text-muted text-xs mt-2">
			Keyboard: Tab selects the spotlight handle · Arrows rotate.
		</p>
	</LogicDemoFrame>
</template>
