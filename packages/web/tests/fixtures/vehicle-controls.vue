<script setup lang="ts">
import { computed, onMounted, reactive, ref, toRef, useTemplateRef } from 'vue'

import Graphic2dBase from '../../app/components/utils/Graphic2dBase.vue'
import VehicleRotationView from '../../app/components/utils/logic/VehicleRotationView.vue'
import VehicleShape from '../../app/components/utils/logic/VehicleShape.vue'
import {
	type HandleState,
	placeOnCircle,
	projectPositionOnSvg,
	useHandleStateRef,
	type VehicleTransform,
} from '../../app/utils/graphic2d'
import { VehicleFront, VehicleSide } from '../../app/utils/vehicleGraphics'
import { VehicleMoveHandler, VehicleYawHandler } from '../../app/utils/vehiclePointerHandlers'

type Handle = 'move' | 'yaw'
const size = { w: 300, h: 200 }
const position = reactive<VehicleTransform>({ dx: 0, dz: 0, ry: 0 })
const handles = reactive<HandleState<Handle>>({
	grab: undefined,
	hover: undefined,
	focus: undefined,
})
const refs = useHandleStateRef(handles)
const graphic = useTemplateRef<InstanceType<typeof Graphic2dBase>>('graphic')
const origin = useTemplateRef<Element>('origin')
const move = useTemplateRef<Element>('move')
const yaw = useTemplateRef<Element>('yaw')
const vehiclePosition = computed(() => projectPositionOnSvg(position, size))
const yawPosition = computed(() => placeOnCircle(20, 45 - position.ry, vehiclePosition.value))
const rotationState = ref<'idle' | 'hover' | 'focus' | 'grab'>('idle')

onMounted(() => {
	if (!move.value || !yaw.value || !origin.value || !graphic.value?.systemZero) {
		throw new Error('Missing vehicle controls fixture handles')
	}
	new VehicleMoveHandler(move.value, graphic.value.systemZero, position, 'move', refs, 'Vehicle')
	new VehicleYawHandler(yaw.value, origin.value, toRef(position, 'ry'), 'yaw', refs, 'Y')
})
</script>

<template>
	<div>
		<Graphic2dBase
			ref="graphic"
			:width="size.w"
			:height="size.h"
			style="width: 150px; height: 100px"
			role="group"
			aria-label="Vehicle controls"
		>
			<VehicleShape
				data-testid="vehicle"
				:position="vehiclePosition"
				:angle="position.ry"
				:move-grabbed="handles.grab === 'move'"
				:move-hovered="handles.hover === 'move'"
				:move-focused="handles.focus === 'move'"
				:rotation-grabbed="handles.grab === 'yaw'"
				:rotation-hovered="handles.hover === 'yaw'"
				:rotation-focused="handles.focus === 'yaw'"
			>
				<template #origin><rect ref="origin" data-testid="origin" /></template>
				<circle data-testid="vehicle-overlay" cx="0" cy="0" r="2" />
			</VehicleShape>
			<rect
				ref="move"
				x="-10"
				y="-10"
				width="20"
				height="20"
				fill="transparent"
				:transform="`translate(${vehiclePosition.x} ${vehiclePosition.y})`"
			/>
			<rect
				ref="yaw"
				x="-7.5"
				y="-7.5"
				width="15"
				height="15"
				fill="transparent"
				:transform="`translate(${yawPosition.x} ${yawPosition.y})`"
			/>
		</Graphic2dBase>
		<button type="button" @click="position.ry = 359">Set yaw to 359</button>
		<div>
			<button
				v-for="state in ['idle', 'hover', 'focus', 'grab'] as const"
				:key="state"
				type="button"
				@click="rotationState = state"
			>
				{{ state }}
			</button>
		</div>
		<VehicleRotationView
			v-for="axis in ['x', 'z'] as const"
			:key="axis"
			:axis="axis"
			:axis-color="axis === 'x' ? 'red' : 'blue'"
			:vehicle-component="axis === 'x' ? VehicleSide : VehicleFront"
			:half-circle="axis === 'x'"
			:label="`${axis} rotation`"
			:angle="30"
			:grabbed="rotationState === 'grab'"
			:hovered="rotationState === 'hover'"
			:focused="rotationState === 'focus'"
		>
			<template #origin><rect data-testid="rotation-origin" /></template>
			<template #handle
				><rect
					data-testid="rotation-handle"
					x="-7"
					y="-7"
					width="14"
					height="14"
					fill="transparent"
			/></template>
		</VehicleRotationView>
	</div>
</template>
