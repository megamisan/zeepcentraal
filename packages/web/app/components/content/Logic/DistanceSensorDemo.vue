<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef, toRef, useTemplateRef } from 'vue'

import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import DistanceDimension from '~/components/utils/DistanceDimension.vue'
import Graphic2dBase from '~/components/utils/Graphic2dBase.vue'
import VehicleShape from '~/components/utils/logic/VehicleShape.vue'
import { useCssBlocked } from '~/composables/useCssBlocked'
import { dimensionOffset, distanceSensor, sensorSignal } from '~/utils/distanceSensor'
import {
	type HandleState,
	local2dConstants,
	placeOnCircle,
	projectPositionOnSvg,
	type Size,
	useHandleStateRef,
	type VehicleTransform,
} from '~/utils/graphic2d.ts'
import { useDynamicColors, VehicleRotationHandle, VehicleSystem } from '~/utils/vehicleGraphics'
import { VehicleMoveHandler, VehicleYawHandler } from '~/utils/vehiclePointerHandlers'

type HandleType = 't' | 'r' | 's' | 'y'

function defaultObjectTransform(): VehicleTransform {
	return { dx: 10, dz: 10, ry: 0 }
}

function defaultSensorTransform(): VehicleTransform {
	return { dx: -20, dz: -20, ry: 0 }
}

const smallScreen = useCssBlocked(),
	intermediateScreen = useCssBlocked(),
	screenMarker = useTemplateRef<HTMLElement>('screenMarker'),
	screenMarker2 = useTemplateRef<HTMLElement>('screenMarker2'),
	gridSize = computed<Size>(() =>
		smallScreen.ready.value && smallScreen.blocked.value
			? { w: 150, h: 250 }
			: intermediateScreen.ready.value && intermediateScreen.blocked.value
				? { w: 200, h: 200 }
				: { w: 400, h: 300 },
	),
	objectTransform = reactive<VehicleTransform>(defaultObjectTransform()),
	sensorTransform = reactive<VehicleTransform>(defaultSensorTransform()),
	translation: HandleType = 't',
	rotation: HandleType = 'r',
	sensor: HandleType = 's',
	yaw: HandleType = 'y',
	handleState = reactive<HandleState<HandleType>>({
		grab: undefined,
		hover: undefined,
		focus: undefined,
	}),
	handleStateRefs = useHandleStateRef<HandleType>(handleState),
	global = ref<boolean>(false),
	distanceResult = computed(() => distanceSensor(objectTransform, sensorTransform, global.value)),
	dimensionAngle = computed(() => (global.value ? 0 : sensorTransform.ry)),
	projection = computed(() => {
		const radians = (dimensionAngle.value * Math.PI) / 180
		const size = gridSize.value
		return {
			x: size.w / 2 + sensorTransform.dx + distanceResult.value.dX * Math.cos(radians),
			y: size.h / 2 - sensorTransform.dz + distanceResult.value.dX * Math.sin(radians),
		}
	}),
	dimensionOffsets = computed(() => {
		const radians = (dimensionAngle.value * Math.PI) / 180
		const xDirection = distanceResult.value.dX < 0 ? -1 : 1
		const zDirection = distanceResult.value.dZ < 0 ? -1 : 1
		const size = gridSize.value
		const start = {
			x: size.w / 2 + sensorTransform.dx,
			y: size.h / 2 - sensorTransform.dz,
		}
		const end = {
			x: size.w / 2 + objectTransform.dx,
			y: size.h / 2 - objectTransform.dz,
		}
		return {
			x: dimensionOffset(
				start,
				projection.value,
				{
					x: -18 * zDirection * Math.sin(radians),
					y: 18 * zDirection * Math.cos(radians),
				},
				size.w,
				size.h,
			),
			z: dimensionOffset(
				projection.value,
				end,
				{
					x: 18 * xDirection * Math.cos(radians),
					y: 18 * xDirection * Math.sin(radians),
				},
				size.w,
				size.h,
			),
		}
	}),
	graphic = useTemplateRef<InstanceType<typeof Graphic2dBase>>('graphic'),
	rotateZero = useTemplateRef<Element>('rotateZero'),
	moveHandle = useTemplateRef<Element>('moveHandle'),
	rotateHandle = useTemplateRef<Element>('rotateHandle'),
	rotateZero1 = useTemplateRef<Element>('rotateZero1'),
	moveHandle1 = useTemplateRef<Element>('moveHandle1'),
	rotateHandle1 = useTemplateRef<Element>('rotateHandle1'),
	vehicleHandlePosition = computed(() => projectPositionOnSvg(objectTransform, gridSize.value)),
	rotateHandlePosition = computed(() =>
		placeOnCircle(20, 45 - objectTransform.ry, vehicleHandlePosition.value),
	),
	sensorHandlePosition = computed(() => projectPositionOnSvg(sensorTransform, gridSize.value)),
	yawHandlePosition = computed(() =>
		placeOnCircle(20, 45 - sensorTransform.ry, sensorHandlePosition.value),
	),
	sensorColors = computed(() =>
		useDynamicColors({
			grabbed: handleState.grab === sensor,
			hovered: handleState.hover === sensor,
			focused: handleState.focus === sensor,
			defaultColor: 'olivedrab',
			grabColor: 'lime',
			hoverColor: 'lime',
			focusColor: 'white',
		}),
	),
	numberFormat = shallowRef<Intl.NumberFormat>()

function format(n: number): string {
	return numberFormat.value?.format(sensorSignal(n)) ?? ''
}

onMounted(() => {
	if (!screenMarker.value || !screenMarker2.value)
		throw new Error('Missing distance sensor screen marker')
	smallScreen.observe(screenMarker.value)
	intermediateScreen.observe(screenMarker2.value)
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
			rotation,
			handleStateRefs,
			'Vehicle Y',
		)
	moveHandle1.value &&
		graphic.value?.systemZero &&
		new VehicleMoveHandler(
			moveHandle1.value,
			graphic.value.systemZero,
			sensorTransform,
			sensor,
			handleStateRefs,
			'Sensor',
		)
	rotateHandle1.value &&
		rotateZero1.value &&
		new VehicleYawHandler(
			rotateHandle1.value,
			rotateZero1.value,
			toRef(sensorTransform, 'ry'),
			yaw,
			handleStateRefs,
			'Sensor Y',
		)
	numberFormat.value = new Intl.NumberFormat(navigator.languages ?? navigator.language ?? 'en-US')
})
</script>

<template>
	<LogicDemoFrame>
		<span
			ref="screenMarker"
			aria-hidden="true"
			class="pointer-events-none fixed top-0 left-0 hidden size-px @max-md/logic:block"
		/>
		<span
			ref="screenMarker2"
			aria-hidden="true"
			class="pointer-events-none fixed top-0 left-0 hidden size-px @max-xl/logic:block"
		/>
		<template #intro>
			<p class="text-muted mb-3">This demo shows how the distance sensor works in 2D.</p>
		</template>
		<div class="flex flex-col @xl/logic:flex-row @xl/logic:items-start gap-2">
			<div class="flex items-start gap-2">
				<div class="flex flex-col rounded-md border border-primary">
					<div class="px-2 py-1 border-b border-primary bg-primary/20 font-bold">
						Direct distance
					</div>
					<div class="px-2 py-1 bg-primary/10 text-right">
						{{ format(distanceResult.direct) }}
					</div>
				</div>
				<div class="flex flex-col rounded-md border border-primary">
					<div class="px-2 py-1 border-b border-primary bg-primary/20 font-bold">
						Axis X distance
					</div>
					<div class="px-2 py-1 bg-primary/10 text-right">
						{{ format(distanceResult.dX) }}
					</div>
				</div>
				<div class="flex flex-col rounded-md border border-primary">
					<div class="px-2 py-1 border-b border-primary bg-primary/20 font-bold">
						Axis Z distance
					</div>
					<div class="px-2 py-1 bg-primary/10 text-right">
						{{ format(distanceResult.dZ) }}
					</div>
				</div>
			</div>
			<div class="flex items-center @xl/logic:self-center">
				<label
					><input type="checkbox" v-model="global" /><span class="inline-block ps-1"
						>Use global coordinate system</span
					></label
				>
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
				aria-label="Distance Sensor: XZ plane view"
			>
				<VehicleShape
					:position="vehicleHandlePosition"
					:angle="objectTransform.ry"
					:move-grabbed="handleState.grab === translation"
					:move-hovered="handleState.hover === translation"
					:move-focused="handleState.focus === translation"
					:rotation-grabbed="handleState.grab === rotation"
					:rotation-hovered="handleState.hover === rotation"
					:rotation-focused="handleState.focus === rotation"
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
				</VehicleShape>
				<g
					xmlns="http://www.w3.org/2000/svg"
					:transform="`translate(${sensorHandlePosition.x} ${sensorHandlePosition.y}) rotate(${sensorTransform.ry})`"
				>
					<rect
						x="0"
						y="0"
						width="0"
						height="0"
						fill="transparent"
						ref="rotateZero1"
						data-testid="sensor-origin"
					/>
					<VehicleSystem
						:hColor="local2dConstants.xColor"
						:vColor="local2dConstants.zColor"
					/>
					<path
						d="M0-12a12 12 0 0 1 0 24a12 12 0 0 1 0-24m0 2a10 10 0 0 0 0 20a10 10 0 0 0 0-20zM1.732 1h4.268v1l3-2l-3-2v1h-4.268a2 2 0 0 0-.732-.732v-4.268h1l-2-3l-2 3h1v4.268a2 2 0 1 0 2.732 2.732z"
						:fill="sensorColors.fill"
						:stroke="sensorColors.stroke"
						:stroke-width="1"
					/>
					<VehicleRotationHandle
						:grabbed="handleState.grab === yaw"
						:hovered="handleState.hover === yaw"
						:focused="handleState.focus === yaw"
						defaultColor="aquamarine"
						grabColor="white"
						hoverColor="lightblue"
						focusColor="gray"
					/>
					<circle cx="0" cy="0" r="1" fill="#008000" />
				</g>
				<DistanceDimension
					axis="x"
					:start-x="gridSize.w / 2 + sensorTransform.dx"
					:start-y="gridSize.h / 2 - sensorTransform.dz"
					:offset-x="dimensionOffsets.x.x"
					:offset-y="dimensionOffsets.x.y"
					:length="distanceResult.dX"
					:angle="dimensionAngle"
					:label="format(Math.abs(distanceResult.dX))"
					:width="gridSize.w"
					:height="gridSize.h"
				/>
				<DistanceDimension
					axis="z"
					:start-x="projection.x"
					:start-y="projection.y"
					:offset-x="dimensionOffsets.z.x"
					:offset-y="dimensionOffsets.z.y"
					:length="distanceResult.dZ"
					:angle="dimensionAngle - 90"
					:label="format(Math.abs(distanceResult.dZ))"
					:width="gridSize.w"
					:height="gridSize.h"
				/>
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
					:class="handleState.grab === rotation ? 'cursor-grab' : 'cursor-move'"
					class="focus:outline-none focus-visible:outline-none"
				/>
				<rect
					fill="transparent"
					x="-10"
					y="-10"
					width="20"
					height="20"
					ref="moveHandle1"
					data-testid="sensor-move-handle"
					:transform="`translate(${sensorHandlePosition.x} ${sensorHandlePosition.y})`"
					:class="handleState.grab === sensor ? 'cursor-grab' : 'cursor-move'"
					class="focus:outline-none focus-visible:outline-none"
				/>
				<rect
					fill="transparent"
					x="-7.5"
					y="-7.5"
					width="15"
					height="15"
					ref="rotateHandle1"
					data-testid="sensor-handle"
					:transform="`translate(${yawHandlePosition.x} ${yawHandlePosition.y})`"
					:class="handleState.grab === yaw ? 'cursor-grab' : 'cursor-move'"
					class="focus:outline-none focus-visible:outline-none"
				/>
			</Graphic2dBase>
			<p class="text-muted text-xs mt-2">
				Keyboard: Tab selects a handle · Arrows move or rotate · Alt: finer rotation.
			</p>
		</div>
	</LogicDemoFrame>
</template>
