<script setup lang="ts">
import { computed, onMounted, reactive, shallowRef, useId, useTemplateRef, watch } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import Graphic2dBase from '~/components/utils/Graphic2dBase.vue'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import { useCssBlocked } from '~/composables/useCssBlocked'
import { useLogicDemoClock } from '~/composables/useLogicDemoClock'
import { initialMoverState, moverPosition, moverTick } from '~/utils/dynamicMover'
import {
	type HandleState,
	projectPositionOnSvg,
	type Size,
	useHandleStateRef,
} from '~/utils/graphic2d.ts'
import {
	AnimatedPointerCaptureHandler,
	AnimatedTranslatePointerCaptureHandler,
} from '~/utils/svgPointerCapture.ts'
import { useDynamicColors } from '~/utils/vehicleGraphics.ts'

type Point = { x: number; y: number }
type Transform = { dx: number; dz: number }
type HandleType = 'start' | 'target' | 'speed'
type Transforms = {
	start: Transform
	end: Transform
	duration: bigint
}

const smallScreen = useCssBlocked(),
	screenMarker = useTemplateRef<HTMLElement>('screenMarker'),
	maxDuration = 9223372036854775807n,
	inputs = reactive({ move: 0, reverse: 0, invert: 0 }),
	internalState = shallowRef(initialMoverState()),
	graphSize = computed<Size>(() =>
		smallScreen.ready.value && smallScreen.blocked.value
			? { w: 300, h: 150 }
			: { w: 600, h: 300 },
	),
	transforms = reactive<Transforms>({
		start: { dx: 10, dz: 10 },
		end: { dx: 0, dz: 32 },
		duration: 2n,
	}),
	start: HandleType = 'start',
	target: HandleType = 'target',
	speed: HandleType = 'speed',
	handleState = reactive<HandleState<HandleType>>({
		grab: undefined,
		hover: undefined,
		focus: undefined,
	}),
	handleStateRefs = useHandleStateRef<HandleType>(handleState),
	animationSpeed = computed(() => 1 / Number(transforms.duration)),
	graphic = useTemplateRef<InstanceType<typeof Graphic2dBase>>('graphic'),
	startHandle = useTemplateRef<SVGRectElement>('startHandle'),
	targetHandle = useTemplateRef<SVGRectElement>('targetHandle'),
	speedHandle = useTemplateRef<SVGRectElement>('speedHandle'),
	ids = { move: useId(), reverse: useId(), invert: useId() },
	arrowId = useId(),
	startPoint = computed(() => projectPositionOnSvg(transforms.start, graphSize.value)),
	targetPoint = computed(() =>
		projectPositionOnSvg(
			{
				dx: transforms.start.dx + transforms.end.dx,
				dz: transforms.start.dz + transforms.end.dz,
			},
			graphSize.value,
		),
	),
	pathAngle = computed(() => (Math.atan2(-transforms.end.dz, transforms.end.dx) * 180) / Math.PI),
	hasPath = computed(() => Math.hypot(transforms.end.dx, transforms.end.dz) >= 1),
	pathEnd = computed(() => {
		const dx = targetPoint.value.x - startPoint.value.x
		const dy = targetPoint.value.y - startPoint.value.y
		const length = Math.hypot(dx, dy)
		const ratio = length > 0 ? Math.min(6 / length, 0.5) : 0
		return { x: targetPoint.value.x - dx * ratio, y: targetPoint.value.y - dy * ratio }
	}),
	position = computed(() => {
		const progress = moverPosition(internalState.value.progress)
		return projectPositionOnSvg(
			{
				dx: transforms.start.dx + transforms.end.dx * progress,
				dz: transforms.start.dz + transforms.end.dz * progress,
			},
			graphSize.value,
		)
	}),
	speedPoint = computed(() =>
		projectPositionOnSvg(
			{
				dx: transforms.start.dx + transforms.end.dx * animationSpeed.value,
				dz: transforms.start.dz + transforms.end.dz * animationSpeed.value,
			},
			graphSize.value,
		),
	),
	positionTransform = computed(() => `translate(${position.value.x} ${position.value.y})`),
	startTransform = computed(
		() =>
			`translate(${startPoint.value.x} ${startPoint.value.y}) rotate(${pathAngle.value + 90})`,
	),
	targetTransform = computed(
		() =>
			`translate(${targetPoint.value.x} ${targetPoint.value.y}) rotate(${pathAngle.value + 90})`,
	),
	startColors = computed(() =>
		useDynamicColors({
			grabbed: handleState.grab === start,
			hovered: handleState.hover === start,
			focused: handleState.focus === start,
			defaultColor: 'purple',
			grabColor: 'pink',
			hoverColor: 'pink',
			focusColor: 'white',
		}),
	),
	targetColors = computed(() =>
		useDynamicColors({
			grabbed: handleState.grab === target,
			hovered: handleState.hover === target,
			focused: handleState.focus === target,
			defaultColor: 'olivedrab',
			grabColor: 'lime',
			hoverColor: 'lime',
			focusColor: 'white',
		}),
	),
	numberFormat = shallowRef<Intl.NumberFormat>(),
	speedTitle = computed(() => `Speed: ${format(transforms.duration)} s`)

const wake = useLogicDemoClock(() => {
	internalState.value = moverTick(internalState.value, inputs, animationSpeed.value)
	return (
		internalState.value.target !== 0 ||
		internalState.value.start !== 0 ||
		(internalState.value.direction !== 0 && animationSpeed.value > 0)
	)
})
watch(() => [inputs.move, inputs.reverse, inputs.invert, animationSpeed.value], wake, {
	flush: 'sync',
})

function format(value: number | bigint): string {
	return numberFormat.value?.format(value) ?? ''
}

class StartPointerHandler extends AnimatedTranslatePointerCaptureHandler<HandleType> {
	constructor(element: Element, zero: Element) {
		super(element, zero, {
			keyboard: {
				label: 'start handle; use arrow keys to move',
				step: 5,
			},
			value: start,
			...handleStateRefs,
			xRef: computed({
				get() {
					return transforms.start.dx
				},
				set: (newValue: number) => {
					transforms.start.dx = this.clampDirection(
						newValue,
						transforms.end.dx,
						this.width,
					)
				},
			}),
			yRef: computed({
				get() {
					return transforms.start.dz
				},
				set: (newValue: number) => {
					transforms.start.dz = this.clampDirection(
						newValue,
						transforms.end.dz,
						this.height,
					)
				},
			}),
		})
	}

	private clampDirection(value: number, offset: number, size: number) {
		const half = (size - 10) / 2
		let start = -half
		let end = half
		if (offset < 0) {
			start -= offset
		} else {
			end -= offset
		}
		return Math.max(start, Math.min(end, value))
	}
}

class TargetPointerHandler extends AnimatedTranslatePointerCaptureHandler<HandleType> {
	constructor(element: Element, zero: Element) {
		super(element, zero, {
			keyboard: {
				label: 'target handle; use arrow keys to move',
				step: 5,
			},
			value: target,
			...handleStateRefs,
			xRef: computed({
				get() {
					return transforms.end.dx + transforms.start.dx
				},
				set(newValue: number) {
					transforms.end.dx = newValue - transforms.start.dx
				},
			}),
			yRef: computed({
				get() {
					return transforms.end.dz + transforms.start.dz
				},
				set(newValue: number) {
					transforms.end.dz = newValue - transforms.start.dz
				},
			}),
		})
	}
}

class SpeedPointerHandler extends AnimatedPointerCaptureHandler<HandleType> {
	constructor(element: Element, zero: Element) {
		super(element, zero, {
			keyboard: {
				label: 'speed handle; use arrow keys to adjust duration; ALT for smaller steps; SHIFT for larger steps; END for minimum duration',
				step: 5,
				smallStep: 1,
				bigStep: 10,
				slider: {
					min: 1n,
					max: maxDuration,
					value: computed(() => transforms.duration),
					orientation: 'vertical',
				},
			},
			value: speed,
			...handleStateRefs,
		})
		element.addEventListener('keydown', (event) => {
			if (event.key === 'End') transforms.duration = 1n
			else return
			event.preventDefault()
		})
	}

	private clampDuration(duration: bigint): bigint {
		if (duration < 1n) {
			return 1n
		}
		if (duration > maxDuration) {
			return maxDuration
		}
		return duration
	}

	private clampRatio(ratio: number): number {
		return Math.min(1, Math.max(1e-19, ratio))
	}

	protected applyPosition(x: number, y: number): void {
		const dx = transforms.end.dx
		const dz = transforms.end.dz
		const lengthSquared = dx * dx + dz * dz
		if (lengthSquared > 0) {
			const ratio = this.clampRatio(
				((x - transforms.start.dx) * dx + (-y - transforms.start.dz) * dz) / lengthSquared,
			)
			transforms.duration = this.clampDuration(BigInt(Math.floor(1 / ratio)))
		}
	}

	protected override applyKeyboardStep(dx: number, dy: number): void {
		const step = dx || -dy
		if (step !== 0) {
			transforms.duration = this.clampDuration(transforms.duration + BigInt(step))
		}
	}
}

onMounted(() => {
	if (!screenMarker.value) throw new Error('Missing dynamic mover screen marker')
	smallScreen.observe(screenMarker.value)
	numberFormat.value = new Intl.NumberFormat(
		navigator.languages ?? navigator.language ?? 'en-US',
		{
			maximumFractionDigits: 0,
		},
	)
	const zero = graphic.value?.systemZero
	const startElement = startHandle.value
	const targetElement = targetHandle.value
	const speedElement = speedHandle.value
	if (!zero || !startElement || !targetElement || !speedElement) {
		throw new Error('Broken template, missing mover graph or handles')
	}
	new StartPointerHandler(startElement, zero)
	new TargetPointerHandler(targetElement, zero)
	new SpeedPointerHandler(speedElement, zero)
})
</script>

<template>
	<LogicDemoFrame>
		<span
			ref="screenMarker"
			aria-hidden="true"
			class="pointer-events-none fixed top-0 left-0 hidden size-px @max-xl/logic:block"
		/>
		<p class="text-muted mb-3">
			Drag the start and target, then adjust the speed handle along their path. Inputs are
			sampled every 0.25 seconds.
		</p>
		<div class="flex flex-col items-start" data-testid="mover-ports">
			<div class="inline-flex max-w-full items-start" data-testid="mover-inputs">
				<LogicDemoField
					:for="ids.move"
					label="M"
					:corners="['top-left']"
					label-class="w-9"
					control-class="w-15"
					v-slot="{ controlClass }"
				>
					<IntegerInput :id="ids.move" v-model="inputs.move" :class="controlClass" />
				</LogicDemoField>
				<LogicDemoField
					:for="ids.reverse"
					label="R"
					:join="['left']"
					label-class="w-9"
					control-class="w-15"
					v-slot="{ controlClass }"
				>
					<IntegerInput
						:id="ids.reverse"
						v-model="inputs.reverse"
						:class="controlClass"
					/>
				</LogicDemoField>
				<LogicDemoField
					:for="ids.invert"
					label="I"
					:corners="['top-right', 'bottom-right']"
					:join="['left']"
					label-class="w-9"
					control-class="w-15"
					v-slot="{ controlClass }"
				>
					<IntegerInput :id="ids.invert" v-model="inputs.invert" :class="controlClass" />
				</LogicDemoField>
			</div>
			<div class="inline-flex max-w-full items-start" data-testid="mover-outputs">
				<LogicDemoField
					label="T"
					:corners="['bottom-left']"
					:join="['top']"
					label-class="w-9"
					control-class="w-15"
					v-slot="{ controlClass }"
				>
					<output :class="controlClass">{{ internalState.target }}</output>
				</LogicDemoField>
				<LogicDemoField
					label="S"
					:corners="['bottom-right']"
					:join="['top', 'left']"
					label-class="w-9"
					control-class="w-15"
					v-slot="{ controlClass }"
				>
					<output :class="controlClass">{{ internalState.start }}</output>
				</LogicDemoField>
			</div>
		</div>
		<div>
			<!-- biome-ignore lint/a11y/useSemanticElements: SVG groups cannot use fieldset. -->
			<Graphic2dBase
				ref="graphic"
				:width="graphSize.w"
				:height="graphSize.h"
				class="mt-3"
				role="group"
				aria-label="Dynamic Mover: Mover animation setup and illustration"
			>
				<g xmlns="http://www.w3.org/2000/svg">
					<defs>
						<marker
							:id="arrowId"
							viewBox="0 0 10 10"
							refX="6"
							refY="5"
							markerWidth="10"
							markerHeight="10"
							markerUnits="userSpaceOnUse"
							orient="auto"
						>
							<path d="M0 0L10 5L0 10" fill="none" stroke="lightblue" />
						</marker>
					</defs>
					<line
						:x1="startPoint.x"
						:y1="startPoint.y"
						:x2="pathEnd.x"
						:y2="pathEnd.y"
						data-testid="mover-path"
						:stroke="handleState.grab === speed ? 'darkcyan' : 'lightblue'"
						stroke-dasharray="4 4"
						:marker-end="hasPath ? `url(#${arrowId})` : undefined"
					/>
					<path
						d="M-10 -2H10a2 2 0 0 1 0 4H-10a2 2 0 0 1 0-4Z"
						stroke-width="1"
						data-testid="mover-endpoint"
						:fill="startColors.fill"
						:stroke="startColors.stroke"
						:transform="startTransform"
					/>
					<path
						d="M-10 -2H10a2 2 0 0 1 0 4H-10a2 2 0 0 1 0-4Z"
						stroke-width="1"
						data-testid="mover-endpoint"
						:fill="targetColors.fill"
						:stroke="targetColors.stroke"
						:transform="targetTransform"
					/>
					<circle
						:cx="speedPoint.x"
						:cy="speedPoint.y"
						r="4"
						stroke-width="2"
						:fill="handleState.hover === speed && !handleState.grab ? 'white' : 'none'"
						:stroke="
							handleState.focus === speed && !handleState.grab
								? 'orange'
								: 'aquamarine'
						"
					/>
					<g :transform="positionTransform" data-testid="mover-platform">
						<rect
							x="-20"
							y="-20"
							width="40"
							height="40"
							rx="3"
							fill="none"
							stroke="pink"
							stroke-width="2"
						/>
						<path
							d="M-20 0H20 M0 -20V20"
							fill="none"
							stroke="pink"
							stroke-width="1"
							opacity=".5"
						/>
					</g>
					<rect
						x="-20"
						y="-20"
						width="40"
						height="40"
						fill="transparent"
						ref="startHandle"
						:transform="`translate(${startPoint.x} ${startPoint.y})`"
						:class="handleState.grab === start ? 'cursor-grab' : 'cursor-move'"
						class="focus:outline-none focus-visible:outline-none"
					>
						<title>
							Start: (X: {{ format(transforms.start.dx) }}, Z:
							{{ format(transforms.start.dz) }})
						</title>
					</rect>
					<rect
						x="-20"
						y="-20"
						width="40"
						height="40"
						fill="transparent"
						ref="targetHandle"
						:transform="`translate(${targetPoint.x} ${targetPoint.y})`"
						:class="handleState.grab === target ? 'cursor-grab' : 'cursor-move'"
						class="focus:outline-none focus-visible:outline-none"
					>
						<title>
							Target: (X: {{ format(transforms.end.dx) }}, Z:
							{{ format(transforms.end.dz) }})
						</title>
					</rect>
					<rect
						x="-10"
						y="-10"
						width="20"
						height="20"
						fill="transparent"
						ref="speedHandle"
						:transform="`translate(${speedPoint.x} ${speedPoint.y})`"
						:class="handleState.grab === speed ? 'cursor-grab' : 'cursor-move'"
						class="focus:outline-none focus-visible:outline-none"
					>
						<title>{{ speedTitle }}</title>
					</rect>
				</g>
			</Graphic2dBase>
		</div>
		<p class="text-muted text-xs mt-2">
			Keyboard: Tab selects a handle · Arrows move or adjust duration · Speed handle: Alt for
			finer steps, Shift for larger steps, End for minimum duration.
		</p>
	</LogicDemoFrame>
</template>
