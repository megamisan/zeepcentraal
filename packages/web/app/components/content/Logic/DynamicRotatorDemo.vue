<script setup lang="ts">
import { computed, shallowRef, useId, watch } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import { useLogicDemoClock } from '~/composables/useLogicDemoClock'
import {
	normalizeAngle,
	type RotatorState,
	rotatorTarget,
	rotatorTick,
} from '~/utils/dynamicRotator'
import { graphic2dConstants, local2dConstants } from '~/utils/graphic2d'

const speed = shallowRef(0)
const mode = shallowRef(0)
const target = shallowRef(900000)
const state = shallowRef<RotatorState>({ angle: 0, angleSignal: 0, stopped: false, crossed: 0 })
const speedId = useId()
const modeId = useId()
const targetId = useId()
const gearClipId = useId()
const targetAngle = computed(() => rotatorTarget(target.value))
const gearPath = `${Array.from({ length: 48 }, (_, index) => {
	const radius = index % 4 < 2 ? 80 : 68
	const angle = (index * Math.PI * 2) / 48
	const x = 120 + Math.sin(angle) * radius
	const y = 120 - Math.cos(angle) * radius
	return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`
}).join(' ')} Z M91 120a29 29 0 1 0 58 0a29 29 0 1 0 -58 0Z`

const wake = useLogicDemoClock(() => {
	const previousAngle = state.value.angle
	state.value = rotatorTick(state.value, {
		speed: speed.value,
		mode: mode.value,
		target: target.value,
	})
	return (
		state.value.crossed !== 0 || (!state.value.stopped && state.value.angle !== previousAngle)
	)
})
watch([speed, mode, target], wake, { flush: 'sync' })
</script>

<template>
	<LogicDemoFrame>
		<p class="text-muted mb-3">
			The point marks the gear's zero angle; the line shows the target. Signals are sampled
			every 0.25 seconds.
		</p>
		<div class="flex flex-col gap-2" data-testid="rotator-ports">
			<div class="flex flex-col @md/logic:flex-row" data-testid="rotator-inputs">
				<div class="inline-flex max-w-full items-start">
					<LogicDemoField
						:for="speedId"
						label="S ÷10k"
						:corners="['top-left', 'min:bottom-left']"
						breakpoint="@md"
						label-class="@max-md/logic:w-15"
						control-class="w-28"
						v-slot="{ controlClass }"
					>
						<IntegerInput
							:id="speedId"
							v-model="speed"
							:fast-step="100"
							:class="controlClass"
						/>
					</LogicDemoField>
					<LogicDemoField
						:for="modeId"
						label="M"
						:corners="['max:top-right', 'max:bottom-right']"
						:join="['left']"
						breakpoint="@md"
						control-class="w-15"
						v-slot="{ controlClass }"
					>
						<IntegerInput :id="modeId" v-model="mode" :class="controlClass" />
					</LogicDemoField>
				</div>
				<LogicDemoField
					:for="targetId"
					label="T ÷10k"
					:corners="['max:bottom-left', 'min:top-right', 'bottom-right']"
					:join="['max:top', 'min:left']"
					breakpoint="@md"
					label-class="@max-md/logic:w-15"
					control-class="w-28"
					v-slot="{ controlClass }"
				>
					<IntegerInput
						:id="targetId"
						v-model="target"
						:fast-step="100"
						:class="controlClass"
					/>
				</LogicDemoField>
			</div>
			<div class="inline-flex max-w-full items-start" data-testid="rotator-outputs">
				<LogicDemoField
					label="C"
					:corners="['top-left', 'bottom-left']"
					control-class="w-12"
					v-slot="{ controlClass }"
				>
					<output :class="controlClass">{{ state.crossed }}</output>
				</LogicDemoField>
				<LogicDemoField
					label="A ×10k"
					:corners="['top-right', 'bottom-right']"
					:join="['left']"
					control-class="w-28"
					v-slot="{ controlClass }"
				>
					<output :class="controlClass">{{ state.angleSignal }}</output>
				</LogicDemoField>
			</div>
		</div>
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="30 30 180 180"
			class="w-full max-w-xs mx-auto mt-3"
			role="img"
			aria-label="Gear with its zero position and target angle"
		>
			<defs>
				<clipPath :id="gearClipId">
					<path :d="gearPath" fill-rule="evenodd" clip-rule="evenodd" />
				</clipPath>
			</defs>
			<g
				:transform="`rotate(${-normalizeAngle(state.angle)} 120 120)`"
				data-testid="rotator-gear"
			>
				<foreignObject
					x="0"
					y="0"
					width="240"
					height="240"
					:clip-path="`url(#${gearClipId})`"
				>
					<div
						style="
							width: 100%;
							height: 100%;
							background: conic-gradient(from 90deg, pink, purple);
						"
					/>
				</foreignObject>
				<circle
					cx="120"
					cy="120"
					r="2"
					:fill="graphic2dConstants.zColor"
					data-testid="rotator-center"
				/>
				<circle
					cx="200"
					cy="120"
					r="5"
					:fill="graphic2dConstants.xColor"
					data-testid="rotator-zero"
				/>
			</g>
			<line
				x1="120"
				y1="120"
				x2="200"
				y2="120"
				:stroke="local2dConstants.zColor"
				stroke-width="1.5"
				:transform="`rotate(${-targetAngle} 120 120)`"
				data-testid="rotator-target"
			/>
		</svg>
	</LogicDemoFrame>
</template>
