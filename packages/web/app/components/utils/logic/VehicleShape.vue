<script setup lang="ts">
import { local2dConstants, type Vector2 } from '~/utils/graphic2d'
import { VehicleRotationHandle, VehicleSystem, VehicleTop } from '~/utils/vehicleGraphics'

defineProps<{
	position: Vector2
	angle: number
	moveGrabbed: boolean
	moveHovered: boolean
	moveFocused: boolean
	rotationGrabbed: boolean
	rotationHovered: boolean
	rotationFocused: boolean
}>()
</script>

<template>
	<g
		xmlns="http://www.w3.org/2000/svg"
		:transform="`translate(${position.x} ${position.y}) rotate(${angle})`"
	>
		<slot name="origin" />
		<VehicleSystem :hColor="local2dConstants.xColor" :vColor="local2dConstants.zColor" />
		<VehicleTop
			:grabbed="moveGrabbed"
			:hovered="moveHovered"
			:focused="moveFocused"
			defaultColor="purple"
			directionColor="orange"
			grabColor="pink"
			hoverColor="pink"
			focusColor="white"
			:centerColor="local2dConstants.yColor"
		/>
		<VehicleRotationHandle
			:grabbed="rotationGrabbed"
			:hovered="rotationHovered"
			:focused="rotationFocused"
			defaultColor="aquamarine"
			grabColor="white"
			hoverColor="lightblue"
			focusColor="gray"
		/>
		<slot />
	</g>
</template>
