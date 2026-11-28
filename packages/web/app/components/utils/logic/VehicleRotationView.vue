<script setup lang="ts">
import { type Component, computed } from 'vue'

import { placeOnCircle } from '~/utils/graphic2d'

const props = defineProps<{
	axis: string
	axisColor: string
	vehicleComponent: Component
	halfCircle?: boolean
	angle: number
	label: string
	grabbed: boolean
	hovered: boolean
	focused: boolean
}>()

const position = computed(() => placeOnCircle(25, -props.angle, { x: 32, y: 32 }))
</script>

<template>
	<!-- biome-ignore lint/a11y/useSemanticElements: SVG groups cannot use fieldset. -->
	<svg
		xmlns="http://www.w3.org/2000/svg"
		width="64"
		height="64"
		viewBox="0 0 64 64"
		class="size-16 select-none touch-none"
		role="group"
		:aria-label="label"
	>
		<text x="0" y="10" :fill="axisColor" class="font-serif text-xl">
			{{ axis }}
		</text>
		<g transform="translate(32 32)">
			<slot name="origin" />
			<path
				:d="
					halfCircle
						? 'M0-25A25 25 0 0 1 0 25'
						: 'M25 0A25 25 0 1 1-25 0A25 25 0 1 1 25 0Z'
				"
				fill="none"
				stroke="white"
				stroke-dasharray="4 8"
			/>
			<component
				:is="vehicleComponent"
				:color="grabbed ? 'pink' : 'purple'"
				:transform="`rotate(${angle})`"
			/>
		</g>
		<g :transform="`translate(${position.x} ${position.y})`">
			<circle
				cx="0"
				cy="0"
				r="5"
				stroke-width="2"
				:stroke="focused && !grabbed ? 'orange' : 'lightgray'"
				:fill="hovered && !grabbed ? 'white' : 'none'"
			/>
			<slot name="handle" />
		</g>
	</svg>
</template>
