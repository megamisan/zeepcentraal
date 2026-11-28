<script setup lang="ts">
import { computed, onMounted, reactive, ref, toRef, useTemplateRef } from 'vue'

import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import Graphic2dBase from '~/components/utils/Graphic2dBase.vue'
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
import { VehicleMoveHandler, VehicleYawHandler } from '~/utils/vehiclePointerHandlers'

type HandleType = 't' | 'r'

const portrait = useCssBlocked(),
	compact = useCssBlocked(),
	portraitMarker = useTemplateRef<HTMLElement>('portraitMarker'),
	compactMarker = useTemplateRef<HTMLElement>('compactMarker'),
	gridSize = computed<Size>(() =>
		portrait.ready.value && compact.ready.value && portrait.blocked.value
			? { w: 150, h: 200 }
			: portrait.ready.value && compact.ready.value && compact.blocked.value
				? { w: 200, h: 150 }
				: { w: 400, h: 200 },
	),
	objectTransform = reactive<VehicleTransform>({ dx: 10, dz: 10, ry: 0 }),
	translation: HandleType = 't',
	rotation: HandleType = 'r',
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
	vehicleHandlePosition = computed(() => projectPositionOnSvg(objectTransform, gridSize.value)),
	rotateHandlePosition = computed(() =>
		placeOnCircle(20, 45 - objectTransform.ry, vehicleHandlePosition.value),
	)

onMounted(() => {
	if (!portraitMarker.value || !compactMarker.value)
		throw new Error('Missing coordinate systems screen markers')
	portrait.observe(portraitMarker.value)
	compact.observe(compactMarker.value)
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
			'Y',
		)
})
</script>

<template>
	<LogicDemoFrame>
		<span
			ref="portraitMarker"
			aria-hidden="true"
			class="pointer-events-none fixed top-0 left-0 hidden size-px @max-md/logic:block"
		/>
		<span
			ref="compactMarker"
			aria-hidden="true"
			class="pointer-events-none fixed top-0 left-0 hidden size-px @max-xl/logic:block"
		/>
		<template #intro>
			<p class="text-muted">
				Global coordinates: the
				<code :class="graphic2dConstants.xClass" class="bg-black/20 px-1">x</code> and
				<code :class="graphic2dConstants.zClass" class="bg-black/20 px-1">z</code> axes
				follow the level's orientation.<br />
				Local coordinates: the
				<code :class="local2dConstants.xClass" class="bg-black/20 px-1">x</code> and
				<code :class="local2dConstants.zClass" class="bg-black/20 px-1">z</code> axes follow
				the Zeep's orientation. Rotate the Zeep to change them.
			</p>
		</template>
		<!-- biome-ignore lint/a11y/useSemanticElements: SVG groups cannot use fieldset. -->
		<Graphic2dBase
			ref="graphic"
			:width="gridSize.w"
			:height="gridSize.h"
			role="group"
			aria-label="Interactive illustration of coordinate systems"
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
					<rect x="0" y="0" width="0" height="0" fill="transparent" ref="rotateZero" />
				</template>
			</VehicleShape>
			<rect
				fill="transparent"
				x="-10"
				y="-10"
				width="20"
				height="20"
				ref="moveHandle"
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
				:transform="`translate(${rotateHandlePosition.x} ${rotateHandlePosition.y})`"
				:class="handleState.grab === rotation ? 'cursor-grab' : 'cursor-move'"
				class="focus:outline-none focus-visible:outline-none"
			/>
		</Graphic2dBase>
		<p class="text-muted text-xs mt-2">
			Keyboard: Tab selects a handle · Arrows move or rotate · Alt: finer rotation.
		</p>
	</LogicDemoFrame>
</template>
