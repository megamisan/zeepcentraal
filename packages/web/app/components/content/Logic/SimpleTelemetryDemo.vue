<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef, toRef, useTemplateRef } from 'vue'

import { LogicDemoFrameXl } from '~/components/common/LogicDemoFrame.ts'
import Graphic2dBase from '~/components/utils/Graphic2dBase.vue'
import VehicleRotationView from '~/components/utils/logic/VehicleRotationView.vue'
import VehicleShape from '~/components/utils/logic/VehicleShape.vue'
import { useCssBlocked } from '~/composables/useCssBlocked'
import {
	graphic2dConstants,
	type HandleState,
	local2dConstants,
	placeOnCircle,
	projectPositionOnSvg,
	type Size,
	useHandleStateRef,
	type VehicleTransform,
} from '~/utils/graphic2d.ts'
import {
	simpleTelemetryEulerSignals,
	simpleTelemetryVelocity,
	velocityDriftFromPointer,
} from '~/utils/simpleTelemetryVelocity'
import {
	AnimatedPointerCaptureHandler,
	AnimatedRotatePointerCaptureHandler,
} from '~/utils/svgPointerCapture.ts'
import { VehicleFront, VehicleSide } from '~/utils/vehicleGraphics'
import { VehicleMoveHandler, VehicleYawHandler } from '~/utils/vehiclePointerHandlers'

type HandleType = 't' | 'r' | 'v' | 'u' | 'p'
type FullVehicleTransform = VehicleTransform & {
	v: { v: number; r: number }
	rx: number
	rz: number
}

function defaultObjectTransform(): FullVehicleTransform {
	return { dx: 10, dz: 10, ry: 0, v: { v: 0, r: 0 }, rx: 0, rz: 0 }
}

const cssBlocked = useCssBlocked()
const gridSize: Size = { w: 300, h: 300 },
	objectTransform = reactive<FullVehicleTransform>(defaultObjectTransform()),
	telemetryVelocity = computed(() =>
		simpleTelemetryVelocity(objectTransform.v.v, objectTransform.v.r, {
			x: objectTransform.rx,
			y: objectTransform.ry,
			z: objectTransform.rz,
		}),
	),
	eulerSignals = computed(() =>
		simpleTelemetryEulerSignals({
			x: objectTransform.rx,
			y: objectTransform.ry,
			z: objectTransform.rz,
		}),
	),
	velocityPath = computed(() => `M0 0H${objectTransform.v.v / 5 + 28}`),
	velocityHandlePath = computed(
		() => `M${objectTransform.v.v / 5 + 28} 0a2 2 0 0 0 4 0a2 2 0 0 0-4 0`,
	),
	translation: HandleType = 't',
	rotationY: HandleType = 'r',
	velocity: HandleType = 'v',
	rotationZ: HandleType = 'u',
	rotationX: HandleType = 'p',
	handleState = reactive<HandleState<HandleType>>({
		grab: undefined,
		hover: undefined,
		focus: undefined,
	}),
	handleStateRefs = useHandleStateRef<HandleType>(handleState),
	graphic = useTemplateRef<InstanceType<typeof Graphic2dBase>>('graphic'),
	rotateZero = useTemplateRef<Element>('rotateZero'),
	moveHandle = useTemplateRef<Element>('moveHandle'),
	rotateHandle = useTemplateRef<Element>('rotateHandle'),
	velocityHandle = useTemplateRef<Element>('velocityHandle'),
	upDotZero = useTemplateRef<Element>('upDotZero'),
	upDotHandle = useTemplateRef<Element>('upDotHandle'),
	pitchZero = useTemplateRef<Element>('pitchZero'),
	pitchHandle = useTemplateRef<Element>('pitchHandle'),
	vehicleHandlePosition = computed(() => projectPositionOnSvg(objectTransform, gridSize)),
	rotateHandlePosition = computed(() =>
		placeOnCircle(20, 45 - objectTransform.ry, vehicleHandlePosition.value),
	),
	velocityHandlePosition = computed(() =>
		placeOnCircle(
			objectTransform.v.v / 5 + 30,
			90 - objectTransform.ry - objectTransform.v.r,
			vehicleHandlePosition.value,
		),
	),
	currentTab = ref<0 | 1 | 2 | 3>(0),
	numberFormat = shallowRef<Intl.NumberFormat>()

class VelocityHandler extends AnimatedPointerCaptureHandler<HandleType> {
	constructor(grabber: Element, zero: Element) {
		super(grabber, zero, {
			keyboard: {
				label: 'Velocity and angle; use arrow keys to change; maintain ALT to use small steps',
				step: 5,
				smallStep: 1,
			},
			value: velocity,
			...handleStateRefs,
		})
	}

	protected applyPosition(x: number, y: number): void {
		objectTransform.v.v = Math.min(200, Math.max(0, (Math.sqrt(x * x + y * y) - 28) * 5))
		objectTransform.v.r = velocityDriftFromPointer(x, y, objectTransform.ry)
	}

	protected override applyKeyboardStep(dx: number, dy: number) {
		if (dx) {
			objectTransform.v.r = this.normalizeAngle(objectTransform.v.r + dx)
		}
		if (dy) {
			objectTransform.v.v = Math.min(200, Math.max(0, objectTransform.v.v - dy))
		}
	}
}

class UpDotHandler extends AnimatedRotatePointerCaptureHandler<HandleType> {
	constructor(grabber: Element, zero: Element) {
		const angle = toRef(objectTransform, 'rz')
		const displayedAngle = computed(() => {
			const signed = -angle.value
			return signed <= -180 ? signed + 360 : signed || 0
		})
		super(grabber, zero, {
			keyboard: {
				label: 'Z rotation; use arrow keys to rotate; maintain ALT to use small steps',
				step: -5,
				smallStep: -1,
				slider: { min: -180, max: 180, value: displayedAngle },
			},
			value: rotationZ,
			...handleStateRefs,
			aRef: angle,
		})
	}
}

class PitchHandler extends AnimatedRotatePointerCaptureHandler<HandleType> {
	constructor(grabber: Element, zero: Element) {
		const angle = toRef(objectTransform, 'rx')
		const displayedAngle = computed(() => -angle.value || 0)
		super(grabber, zero, {
			keyboard: {
				label: 'X rotation; use arrow keys to rotate; maintain ALT to use small steps',
				step: -5,
				smallStep: -1,
				slider: { min: -90, max: 90, value: displayedAngle },
			},
			value: rotationX,
			...handleStateRefs,
			aRef: angle,
			angleRange: '-90..90',
		})
	}
}

function tabButtonClass(i: 0 | 1 | 2 | 3): string[] {
	if (currentTab.value === i) {
		return ['bg-gray-800', 'active']
	}
	return ['bg-black', 'hover:bg-gray-800']
}

function toRadians(a: number): number {
	return (a * Math.PI) / 180
}

function format(n: number): string {
	return numberFormat.value?.format(n) ?? ''
}

onMounted(() => {
	moveHandle.value &&
		graphic.value?.systemZero &&
		new VehicleMoveHandler(
			moveHandle.value,
			graphic.value.systemZero,
			objectTransform,
			translation,
			handleStateRefs,
			'Vehicle',
		)
	rotateHandle.value &&
		rotateZero.value &&
		new VehicleYawHandler(
			rotateHandle.value,
			rotateZero.value,
			toRef(objectTransform, 'ry'),
			rotationY,
			handleStateRefs,
			'Y',
		)
	velocityHandle.value &&
		rotateZero.value &&
		new VelocityHandler(velocityHandle.value, rotateZero.value)
	upDotHandle.value && upDotZero.value && new UpDotHandler(upDotHandle.value, upDotZero.value)
	pitchHandle.value && pitchZero.value && new PitchHandler(pitchHandle.value, pitchZero.value)
	numberFormat.value = new Intl.NumberFormat(navigator.languages ?? navigator.language ?? 'en-US')
})
</script>

<template>
	<LogicDemoFrameXl :css-blocked="cssBlocked">
		<template #intro>
			<p class="text-muted mb-3">
				This demo shows how telemetry values change as you adjust the Zeep. It assumes
				horizontal global velocity and uses the same velocity at the Zeep's position and
				center of mass. In the game, rotation around an offset center of mass can produce a
				different local velocity.
			</p>
		</template>
		<div class="flex flex-col gap-2 @xl/logic:flex-row">
			<div class="min-w-0 flex-1">
				<div class="overflow-x-auto">
					<div class="flex w-max button-group">
						<button
							type="button"
							class="py-2 px-3 border-t border-x border-gray-500 rounded-tl-lg whitespace-nowrap focus:z-2"
							:class="tabButtonClass(0)"
							@click="currentTab = 0"
						>
							Speed / Heading
						</button>
						<button
							type="button"
							class="py-2 px-3 border-t border-e border-gray-500 whitespace-nowrap focus:z-2"
							:class="tabButtonClass(1)"
							@click="currentTab = 1"
						>
							Drift / Local
						</button>
						<button
							type="button"
							class="py-2 px-3 border-t border-e border-gray-500 whitespace-nowrap focus:z-2"
							:class="tabButtonClass(2)"
							@click="currentTab = 2"
						>
							Global / Compass
						</button>
						<button
							type="button"
							class="py-2 px-3 border-t border-e border-gray-500 rounded-tr-lg whitespace-nowrap focus:z-2"
							:class="tabButtonClass(3)"
							@click="currentTab = 3"
						>
							Euler / Lookat
						</button>
					</div>
				</div>
				<div class="rounded-b-lg rounded-tr-lg border border-gray-500 mb-3 p-5 panels">
					<div v-if="currentTab === 0" class="flex gap-2 items-start">
						<div class="flex gap-2">
							<div class="flex flex-col rounded-md border border-primary">
								<div
									class="px-2 py-1 border-b border-primary bg-primary/20 font-bold"
								>
									Velocity magnitude
								</div>
								<div class="px-2 py-1 bg-primary/10 text-right">
									{{ format(Math.floor(objectTransform.v.v * 100)) }}
								</div>
							</div>
							<div class="flex flex-col rounded-md border border-primary">
								<div
									class="px-2 py-1 border-b border-primary bg-primary/20 font-bold"
								>
									Global Y-axis
								</div>
								<div class="px-2 py-1 bg-primary/10 text-right">
									{{ format(telemetryVelocity.heading) }}
								</div>
							</div>
							<div class="flex flex-col rounded-md border border-primary">
								<div
									class="px-2 py-1 border-b border-primary bg-primary/20 font-bold"
								>
									Up Dot Vector
								</div>
								<div class="px-2 py-1 bg-primary/10 text-right">
									{{ telemetryVelocity.upDot }}
								</div>
							</div>
						</div>
					</div>
					<div v-if="currentTab === 1" class="flex gap-2 items-start">
						<div class="flex flex-col rounded-md border border-primary">
							<div class="px-2 py-1 border-b border-primary bg-primary/20 font-bold">
								Drift angle
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{ format(telemetryVelocity.drift) }}
							</div>
						</div>
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="local2dConstants.xClass"
							>
								Local X
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{ format(Math.floor(telemetryVelocity.local.x * 100)) }}
							</div>
						</div>
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="local2dConstants.yClass"
							>
								Local Y
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{ format(Math.floor(telemetryVelocity.local.y * 100)) }}
							</div>
						</div>
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="local2dConstants.zClass"
							>
								Local Z
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{ format(Math.floor(telemetryVelocity.local.z * 100)) }}
							</div>
						</div>
					</div>
					<div v-if="currentTab === 2" class="flex gap-2 items-start">
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="graphic2dConstants.xClass"
							>
								Global X
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{ format(Math.floor(telemetryVelocity.global.x * 100)) }}
							</div>
						</div>
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="graphic2dConstants.yClass"
							>
								Global Y
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{ format(Math.floor(telemetryVelocity.global.y * 100)) }}
							</div>
						</div>
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="graphic2dConstants.zClass"
							>
								Global Z
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{ format(Math.floor(telemetryVelocity.global.z * 100)) }}
							</div>
						</div>
						<div class="flex flex-col rounded-md border border-primary">
							<div class="px-2 py-1 border-b border-primary bg-primary/20 font-bold">
								Global compass
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{ format(telemetryVelocity.compass) }}
							</div>
						</div>
					</div>
					<div v-if="currentTab === 3" class="flex gap-2 items-start">
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="graphic2dConstants.xClass"
							>
								Angle X
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{ format(eulerSignals.x) }}
							</div>
						</div>
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="graphic2dConstants.yClass"
							>
								Angle Y
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{ format(eulerSignals.y) }}
							</div>
						</div>
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="graphic2dConstants.zClass"
							>
								Angle Z
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{ format(eulerSignals.z) }}
							</div>
						</div>
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="graphic2dConstants.xClass"
							>
								Lookat X
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{
									format(
										Math.floor(
											Math.sin(toRadians(objectTransform.ry)) *
												Math.cos(toRadians(360 - objectTransform.rx)) *
												10000,
										),
									)
								}}
							</div>
						</div>
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="graphic2dConstants.yClass"
							>
								Lookat Y
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{
									format(
										Math.floor(
											Math.sin(toRadians(360 - objectTransform.rx)) * -10000,
										),
									)
								}}
							</div>
						</div>
						<div class="flex flex-col rounded-md border border-primary">
							<div
								class="px-2 py-1 border-b border-primary bg-black/20 font-bold"
								:class="graphic2dConstants.zClass"
							>
								Lookat Z
							</div>
							<div class="px-2 py-1 bg-primary/10 text-right">
								{{
									format(
										Math.floor(
											Math.cos(toRadians(objectTransform.ry)) *
												Math.cos(toRadians(360 - objectTransform.rx)) *
												10000,
										),
									)
								}}
							</div>
						</div>
					</div>
					<p v-if="currentTab === 3" class="text-muted text-xs mt-3">
						The demo limits its X control to -90°–90°. At vertical orientations, Euler
						angles are ambiguous; the demo uses one equivalent representation, which may
						differ from the game's output.
					</p>
				</div>
			</div>
			<div class="flex flex-row items-center gap-2 @xl/logic:flex-col">
				<VehicleRotationView
					axis="z"
					:axis-color="graphic2dConstants.zColor"
					:vehicle-component="VehicleFront"
					:angle="objectTransform.rz"
					label="Simple Telemetry: Z rotation view"
					:grabbed="handleState.grab === rotationZ"
					:hovered="handleState.hover === rotationZ && !handleState.grab"
					:focused="handleState.focus === rotationZ && !handleState.grab"
				>
					<template #origin><rect ref="upDotZero" data-testid="roll-origin" /></template>
					<template #handle>
						<rect
							x="-7"
							y="-7"
							width="14"
							height="14"
							fill="transparent"
							ref="upDotHandle"
							data-testid="roll-handle"
							:class="handleState.grab === rotationZ ? 'cursor-grab' : 'cursor-move'"
							class="focus:outline-none focus-visible:outline-none"
						/>
					</template>
				</VehicleRotationView>
				<VehicleRotationView
					axis="x"
					:axis-color="graphic2dConstants.xColor"
					:vehicle-component="VehicleSide"
					half-circle
					:angle="objectTransform.rx"
					label="Simple Telemetry: X rotation view"
					:grabbed="handleState.grab === rotationX"
					:hovered="handleState.hover === rotationX && !handleState.grab"
					:focused="handleState.focus === rotationX && !handleState.grab"
				>
					<template #origin><rect ref="pitchZero" data-testid="pitch-origin" /></template>
					<template #handle>
						<rect
							x="-7"
							y="-7"
							width="14"
							height="14"
							fill="transparent"
							ref="pitchHandle"
							data-testid="pitch-handle"
							:class="handleState.grab === rotationX ? 'cursor-grab' : 'cursor-move'"
							class="focus:outline-none focus-visible:outline-none"
						/>
					</template>
				</VehicleRotationView>
				<button
					type="button"
					class="py-1 px-2 border border-gray-500 rounded-lg hover:bg-gray-800"
					@click="Object.assign(objectTransform, defaultObjectTransform())"
				>
					Reset
				</button>
			</div>
		</div>
		<div class="flex flex-col items-center">
			<!-- biome-ignore lint/a11y/useSemanticElements: SVG groups cannot use fieldset. -->
			<Graphic2dBase
				ref="graphic"
				:width="gridSize.w"
				:height="gridSize.h"
				:showGraduations="true"
				class="max-w-xl"
				role="group"
				aria-label="Simple Telemetry: XZ plane view"
			>
				<VehicleShape
					:position="vehicleHandlePosition"
					:angle="objectTransform.ry"
					:move-grabbed="handleState.grab === translation"
					:move-hovered="handleState.hover === translation"
					:move-focused="handleState.focus === translation"
					:rotation-grabbed="handleState.grab === rotationY"
					:rotation-hovered="handleState.hover === rotationY"
					:rotation-focused="handleState.focus === rotationY"
				>
					<template #origin>
						<rect
							x="0"
							y="0"
							width="0"
							height="0"
							fill="transparent"
							ref="rotateZero"
							data-testid="vehicle-origin"
						/>
					</template>
					<g :transform="`rotate(${objectTransform.v.r - 90})`">
						<path
							:d="velocityPath"
							:stroke="handleState.grab === velocity ? 'blue' : 'lightblue'"
							stroke-width="1"
						/>
						<path
							:d="velocityHandlePath"
							stroke-width="1"
							:stroke="
								handleState.focus === velocity && !handleState.grab
									? 'orange'
									: 'lightgray'
							"
							:fill="
								handleState.hover === velocity && !handleState.grab
									? 'white'
									: 'none'
							"
						/>
					</g>
				</VehicleShape>
				<rect
					fill="transparent"
					x="-10"
					y="-10"
					width="20"
					height="20"
					ref="moveHandle"
					data-testid="move-handle"
					:transform="`translate(${vehicleHandlePosition.x} ${vehicleHandlePosition.y})`"
					:class="handleState.grab === translation ? 'cursor-grab' : 'cursor-move'"
					class="focus:outline-none focus-visible:outline-none"
				/>
				<rect
					fill="transparent"
					x="-7.5"
					y="-7.5"
					width="15"
					height="15"
					ref="rotateHandle"
					data-testid="rotation-handle"
					:transform="`translate(${rotateHandlePosition.x} ${rotateHandlePosition.y})`"
					:class="handleState.grab === rotationY ? 'cursor-grab' : 'cursor-move'"
					class="focus:outline-none focus-visible:outline-none"
				/>
				<rect
					fill="transparent"
					x="-5"
					y="-5"
					width="10"
					height="10"
					ref="velocityHandle"
					data-testid="velocity-handle"
					:transform="`translate(${velocityHandlePosition.x} ${velocityHandlePosition.y})`"
					:class="handleState.grab === velocity ? 'cursor-grab' : 'cursor-move'"
					class="focus:outline-none focus-visible:outline-none"
				/>
			</Graphic2dBase>
			<p class="text-muted text-xs mt-2">
				Keyboard: Tab selects a handle · Arrows move, rotate or adjust velocity · Alt: finer
				rotation or velocity.
			</p>
		</div>
	</LogicDemoFrameXl>
</template>

<style scoped lang="css">
.button-group .active:not(:first-child) {
	z-index: 1;
}
</style>
