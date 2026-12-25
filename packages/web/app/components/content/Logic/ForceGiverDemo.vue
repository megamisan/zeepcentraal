<script setup lang="ts">
import { Euler, Quaternion } from 'three'
import { computed, onMounted, reactive, shallowReactive, useId, useTemplateRef, watch } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import { LogicDemoFrameXl } from '~/components/common/LogicDemoFrame.ts'
import Graphic2dBase from '~/components/utils/Graphic2dBase.vue'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import VehicleRotationView from '~/components/utils/logic/VehicleRotationView.vue'
import VehicleShape from '~/components/utils/logic/VehicleShape.vue'
import { useCssBlocked } from '~/composables/useCssBlocked'
import { useLogicDemoClock } from '~/composables/useLogicDemoClock'
import {
	type ForceInputs,
	type ForceSystem,
	forceTick,
	type ForceType,
	forceVector,
	initialVehicleState,
	vehicleMoving,
	type VehicleState,
} from '~/utils/forceGiver'
import {
	graphic2dConstants,
	type HandleState,
	placeOnCircle,
	projectPositionOnSvg,
	type Size,
	useHandleStateRef,
} from '~/utils/graphic2d'
import {
	AnimatedPointerCaptureHandler,
	AnimatedRotatePointerCaptureHandler,
} from '~/utils/svgPointerCapture.ts'
import { VehicleFront, VehicleSide } from '~/utils/vehicleGraphics'

type HandleType = 't' | 'r' | 'u' | 'p'

const releaseCaptures: Array<() => void> = [],
	smallScreen = useCssBlocked(),
	bigScreen = useCssBlocked(),
	screenMarker = useTemplateRef<HTMLElement>('screenMarker'),
	screenMarker2 = useTemplateRef<HTMLElement>('screenMarker2'),
	cssBlocked = useCssBlocked(),
	gridSize = computed<Size>(() => {
		const big = bigScreen.ready.value && bigScreen.blocked.value ? 1 : 0
		const blocked = cssBlocked.ready.value && cssBlocked.blocked.value ? 1 : 0
		const small = smallScreen.ready.value && smallScreen.blocked.value ? 1 : 0
		const scale = (small ? 3 : undefined) ?? (blocked ? 2 : undefined) ?? (big ? 1 : 0)
		return { w: 300 - scale * 50, h: 300 - scale * 50 }
	}),
	inputs = reactive<ForceInputs>({
		trigger: 0,
		x: 0,
		y: 0,
		z: 10000,
		system: 'local',
		type: 'acceleration',
	}),
	state = shallowReactive<VehicleState>(initialVehicleState()),
	graphic = useTemplateRef<InstanceType<typeof Graphic2dBase>>('graphic'),
	translation: HandleType = 't',
	rotationY: HandleType = 'r',
	rotationX: HandleType = 'u',
	rotationZ: HandleType = 'p',
	handleState = reactive<HandleState<HandleType>>({
		grab: undefined,
		hover: undefined,
		focus: undefined,
	}),
	handleStateRefs = useHandleStateRef<HandleType>(handleState),
	moveHandle = useTemplateRef<SVGRectElement>('moveHandle'),
	rotateHandle = useTemplateRef<SVGRectElement>('rotateHandle'),
	rotateZero = useTemplateRef<SVGRectElement>('rotateZero'),
	rollZero = useTemplateRef<Element>('rollZero'),
	rollHandle = useTemplateRef<Element>('rollHandle'),
	pitchZero = useTemplateRef<Element>('pitchZero'),
	pitchHandle = useTemplateRef<Element>('pitchHandle'),
	ids = { trigger: useId(), x: useId(), y: useId(), z: useId(), system: useId(), type: useId() },
	euler = computed(() => new Euler().setFromQuaternion(state.orientation, 'YXZ')),
	yaw = rotationAngle('y', 1),
	roll = rotationAngle('z', -1),
	pitch = rotationAngle('x', -1),
	rollAngle = computed(() => -roll.value || 0),
	pitchAngle = computed(() => -pitch.value || 0),
	vehicleHandlePosition = computed(() =>
		projectPositionOnSvg(
			{
				dx: state.position.x,
				dz: state.position.z,
			},
			gridSize.value,
		),
	),
	rotateHandlePosition = computed(() =>
		placeOnCircle(20, 45 - yaw.value, vehicleHandlePosition.value),
	),
	velocityUndefined = computed(() => inputs.system === 'velocity' && !forceVector(state, inputs))

function rotationAngle(axis: 'x' | 'y' | 'z', direction: 1 | -1) {
	return computed({
		get: () => (euler.value[axis] * direction * 180) / Math.PI,
		set: (angle: number) => {
			const rotation = euler.value.clone()
			rotation[axis] = (angle * direction * Math.PI) / 180
			state.orientation = new Quaternion().setFromEuler(rotation)
		},
	})
}

function rotationHandlePosition(axis: 'x' | 'z'): { x: number; y: number } {
	const angle = euler.value[axis] * (axis === 'z' ? -1 : 1)
	return { x: 25 * Math.cos(angle), y: 25 * Math.sin(angle) }
}

const wake = useLogicDemoClock(() => {
	Object.assign(state, forceTick(state, inputs, gridSize.value))
	const activeForce = inputs.trigger === 1 && (forceVector(state, inputs)?.lengthSq() ?? 0) > 0
	return vehicleMoving(state) || activeForce
})
watch(() => [inputs.trigger, inputs.x, inputs.y, inputs.z, inputs.system, inputs.type], wake, {
	flush: 'sync',
})
watch(
	() => inputs.trigger,
	(trigger) => {
		if (trigger === 1)
			releaseCaptures.forEach((release) => {
				release()
			})
	},
	{ flush: 'sync' },
)

function resetVehicle(): void {
	if (inputs.trigger !== 1) Object.assign(state, initialVehicleState())
}

class MoveHandler extends AnimatedPointerCaptureHandler<HandleType> {
	constructor(grabber: Element, zero: Element) {
		super(grabber, zero, {
			keyboard: {
				label: 'Vehicle position; use arrow keys to move',
				step: 5,
			},
			value: translation,
			...handleStateRefs,
		})
	}

	protected applyPosition(x: number, y: number): void {
		const position = state.position.clone()
		position.x = this.clamp(x, this.width)
		position.z = this.clamp(-y, this.height)
		state.position = position
	}

	protected override applyKeyboardStep(dx: number, dy: number): void {
		const position = state.position.clone()
		position.x = this.clamp(position.x + dx, this.width)
		position.z = this.clamp(position.z - dy, this.height)
		state.position = position
	}
}

class RotationHandler extends AnimatedRotatePointerCaptureHandler<HandleType> {
	constructor(element: Element, zero: Element) {
		super(element, zero, {
			keyboard: {
				label: 'Y rotation; use arrow keys to rotate; maintain ALT to use small steps',
				step: 5,
				smallStep: 1,
				slider: { min: -180, max: 180, value: yaw },
			},
			value: rotationY,
			...handleStateRefs,
			aRef: yaw,
			aOffset: 45,
			angleRange: '-180..180',
		})
	}
}

class RollHandler extends AnimatedRotatePointerCaptureHandler<HandleType> {
	constructor(element: Element, zero: Element) {
		super(element, zero, {
			keyboard: {
				label: 'Z rotation; use arrow keys to rotate',
				step: -5,
				slider: { min: -180, max: 180, value: rollAngle },
			},
			value: rotationZ,
			...handleStateRefs,
			aRef: roll,
			angleRange: '-180..180',
		})
	}
}

class PitchHandler extends AnimatedRotatePointerCaptureHandler<HandleType> {
	constructor(element: Element, zero: Element) {
		super(element, zero, {
			keyboard: {
				label: 'X rotation; use arrow keys to rotate',
				step: -5,
				slider: { min: -90, max: 90, value: pitchAngle },
			},
			value: rotationX,
			...handleStateRefs,
			aRef: pitch,
			angleRange: '-90..90',
		})
	}
}

const systems: ForceSystem[] = ['local', 'world', 'velocity', 'local rotation', 'world rotation']
const types: ForceType[] = ['acceleration', 'force', 'impulse', 'velocity change']

onMounted((): void => {
	const zero = graphic.value?.systemZero
	if (
		!zero ||
		!moveHandle.value ||
		!rotateHandle.value ||
		!rotateZero.value ||
		!rollHandle.value ||
		!rollZero.value ||
		!pitchHandle.value ||
		!pitchZero.value ||
		!screenMarker.value ||
		!screenMarker2.value
	) {
		throw new Error('Broken template, missing force giver graph, handles or markers')
	}
	smallScreen.observe(screenMarker.value)
	bigScreen.observe(screenMarker2.value)
	const handlers = [
		new MoveHandler(moveHandle.value, zero),
		new RotationHandler(rotateHandle.value, rotateZero.value),
		new RollHandler(rollHandle.value, rollZero.value),
		new PitchHandler(pitchHandle.value, pitchZero.value),
	]
	releaseCaptures.push(...handlers.map((handler) => handler.releaseCapture.bind(handler)))
})
</script>

<template>
	<LogicDemoFrameXl :css-blocked="cssBlocked" data-testid="force-demo">
		<span
			ref="screenMarker"
			aria-hidden="true"
			class="pointer-events-none fixed top-0 left-0 hidden size-px @max-md/logic:block"
		/>
		<span
			ref="screenMarker2"
			aria-hidden="true"
			class="pointer-events-none fixed top-0 left-0 hidden size-px @max-3xl/logic:block"
		/>
		<template #intro>
			<p class="text-muted mb-3">
				The vehicle starts at rest. Drag the vehicle and rotation handles, or use the arrow
				keys, to adjust its position and orientation while Trigger is 0. Each tick is 0.25
				seconds, so the difference between time-dependent and direct modes is less visible
				than at the game's 1/90-second tick. This is a simplified simulation.
			</p>
		</template>
		<div class="flex flex-col gap-4 @md/logic:flex-row">
			<div class="min-w-0 flex-1">
				<div class="flex flex-col gap-2" data-testid="force-ports">
					<div
						class="inline-flex max-w-full items-start flex-col @sm/logic:flex-row"
						data-testid="force-config"
					>
						<LogicDemoField
							:for="ids.system"
							label="System"
							:corners="['top-left', 'min:bottom-left', 'max:top-right']"
							label-class="@max-sm/logic:w-17"
							control-class="w-32"
							v-slot="{ controlClass }"
						>
							<select
								:id="ids.system"
								v-model="inputs.system"
								:title="inputs.system"
								:class="controlClass"
							>
								<option v-for="system in systems" :key="system" :value="system">
									{{ system }}
								</option>
							</select>
						</LogicDemoField>
						<LogicDemoField
							:for="ids.type"
							label="Type"
							:corners="['max:bottom-left', 'min:top-right', 'bottom-right']"
							:join="['max:top', 'min:left']"
							label-class="@max-sm/logic:w-17"
							control-class="w-32"
							v-slot="{ controlClass }"
						>
							<select
								:id="ids.type"
								v-model="inputs.type"
								:title="inputs.type"
								:class="controlClass"
							>
								<option v-for="type in types" :key="type" :value="type">
									{{ type }}
								</option>
							</select>
						</LogicDemoField>
					</div>
					<div data-testid="force-trigger">
						<LogicDemoField
							:for="ids.trigger"
							label="Trigger"
							:corners="['top-left', 'bottom-left', 'top-right', 'bottom-right']"
							control-class="w-25"
							v-slot="{ controlClass }"
						>
							<IntegerInput
								:id="ids.trigger"
								v-model="inputs.trigger"
								:class="controlClass"
							/>
						</LogicDemoField>
					</div>
					<div
						class="flex flex-col @xl/logic:flex-row items-start"
						data-testid="force-axes"
					>
						<div class="inline-flex max-w-full items-start">
							<LogicDemoField
								:for="ids.x"
								label="X"
								:corners="['top-left', 'min:bottom-left']"
								breakpoint="@xl"
								label-class="@max-xl/logic:w-8"
								control-class="w-30"
								v-slot="{ controlClass }"
							>
								<IntegerInput
									:id="ids.x"
									v-model="inputs.x"
									:fast-step="100"
									:class="controlClass"
								/>
							</LogicDemoField>
							<LogicDemoField
								:for="ids.y"
								label="Y"
								:corners="['max:top-right', 'max:bottom-right']"
								:join="['left']"
								breakpoint="@xl"
								control-class="w-30"
								v-slot="{ controlClass }"
							>
								<IntegerInput
									:id="ids.y"
									v-model="inputs.y"
									:fast-step="100"
									:class="controlClass"
								/>
							</LogicDemoField>
						</div>
						<LogicDemoField
							:for="ids.z"
							label="Z"
							:corners="['max:bottom-left', 'min:top-right', 'bottom-right']"
							:join="['max:top', 'min:left']"
							breakpoint="@xl"
							label-class="@max-xl/logic:w-8"
							control-class="w-30"
							v-slot="{ controlClass }"
						>
							<IntegerInput
								:id="ids.z"
								v-model="inputs.z"
								:fast-step="100"
								:class="controlClass"
							/>
						</LogicDemoField>
					</div>
				</div>
				<p v-if="velocityUndefined" class="mt-2">
					The velocity coordinate system is undefined while the vehicle is stationary.
				</p>
			</div>
			<div
				class="flex flex-row items-center gap-2 @md/logic:flex-col"
				data-testid="force-graphics"
			>
				<VehicleRotationView
					axis="z"
					:axis-color="graphic2dConstants.zColor"
					:vehicle-component="VehicleFront"
					:angle="roll"
					label="Force Giver: Z rotation view"
					:grabbed="handleState.grab === rotationZ"
					:hovered="handleState.hover === rotationZ && !handleState.grab"
					:focused="handleState.focus === rotationZ && !handleState.grab"
				>
					<template #origin><rect ref="rollZero" /></template>
					<template #handle>
						<rect
							x="-7"
							y="-7"
							width="14"
							height="14"
							fill="transparent"
							ref="rollHandle"
							:class="[
								{ hidden: inputs.trigger === 1 },
								handleState.grab === rotationZ ? 'cursor-grab' : 'cursor-move',
							]"
							class="focus:outline-none focus-visible:outline-none"
						/>
					</template>
				</VehicleRotationView>
				<VehicleRotationView
					axis="x"
					:axis-color="graphic2dConstants.xColor"
					:vehicle-component="VehicleSide"
					half-circle
					:angle="pitch"
					label="Force Giver: X rotation view"
					:grabbed="handleState.grab === rotationX"
					:hovered="handleState.hover === rotationX && !handleState.grab"
					:focused="handleState.focus === rotationX && !handleState.grab"
				>
					<template #origin><rect ref="pitchZero" /></template>
					<template #handle>
						<rect
							x="-7"
							y="-7"
							width="14"
							height="14"
							fill="transparent"
							ref="pitchHandle"
							:class="[
								{ hidden: inputs.trigger === 1 },
								handleState.grab === rotationX ? 'cursor-grab' : 'cursor-move',
							]"
							class="focus:outline-none focus-visible:outline-none"
						/>
					</template>
				</VehicleRotationView>
				<button
					type="button"
					class="py-1 px-2 border border-gray-500 rounded-lg hover:bg-gray-800 disabled:opacity-40"
					:disabled="inputs.trigger === 1"
					@click="resetVehicle"
				>
					Reset vehicle
				</button>
			</div>
		</div>
		<div class="flex flex-col items-center">
			<!-- biome-ignore lint/a11y/useSemanticElements: SVG groups cannot use fieldset. -->
			<Graphic2dBase
				ref="graphic"
				:width="gridSize.w"
				:height="gridSize.h"
				:show-graduations="true"
				class="max-w-xl mt-3"
				role="group"
				aria-label="ForceGiver: XZ plane view"
			>
				<VehicleShape
					:position="vehicleHandlePosition"
					:angle="yaw"
					:move-grabbed="handleState.grab === translation"
					:move-hovered="handleState.hover === translation"
					:move-focused="handleState.focus === translation"
					:rotation-grabbed="handleState.grab === rotationY"
					:rotation-hovered="handleState.hover === rotationY"
					:rotation-focused="handleState.focus === rotationY"
					data-testid="force-vehicle"
				>
					<template #origin><rect ref="rotateZero" fill="transparent" /></template>
				</VehicleShape>
				<rect
					fill="transparent"
					x="-10"
					y="-10"
					width="20"
					height="20"
					ref="moveHandle"
					:transform="`translate(${vehicleHandlePosition.x} ${vehicleHandlePosition.y})`"
					:class="[
						{ hidden: inputs.trigger === 1 },
						handleState.grab === translation ? 'cursor-grab' : 'cursor-move',
					]"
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
					:class="[
						{ hidden: inputs.trigger === 1 },
						handleState.grab === rotationY ? 'cursor-grab' : 'cursor-move',
					]"
					class="focus:outline-none focus-visible:outline-none"
				/>
			</Graphic2dBase>
			<p class="text-muted text-xs mt-2">
				Keyboard: Tab selects a handle · Arrows move or rotate · Alt: finer rotation.
				Handles are disabled when Trigger is 1.
			</p>
		</div>
	</LogicDemoFrameXl>
</template>
