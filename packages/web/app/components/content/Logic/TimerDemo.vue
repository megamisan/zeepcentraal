<script setup lang="ts">
import { ref, useId } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import { useLogicDemoInterval } from '~/composables/useLogicDemoInterval'

const initial = ref<number>(0),
	start = ref<number>(0),
	end = ref<number>(0),
	timer = ref<number>(0),
	initialId = useId(),
	startId = useId()
let previous = 0

function updateTimer() {
	const current = start.value
	if (timer.value > 0) {
		timer.value--
		if (timer.value === 0) {
			end.value = 1
		}
	} else {
		end.value = 0
	}
	if (current === 1 && previous === 0) {
		timer.value = initial.value
	}
	previous = current
}

useLogicDemoInterval(updateTimer, { interval: 500 })
</script>

<template>
	<LogicDemoFrame>
		<p class="mb-2">
			In this demo, each tick lasts 0.5 seconds. The Start input is read on each tick.
		</p>
		<div class="flex flex-col items-start">
			<div class="inline-flex max-w-full shrink-0">
				<LogicDemoField
					:for="initialId"
					label="Initial"
					:corners="['top-left']"
					label-class="w-17"
					control-class="w-25"
					v-slot="{ controlClass }"
				>
					<IntegerInput
						:id="initialId"
						:min="0"
						v-model="initial"
						:class="controlClass"
					/>
				</LogicDemoField>
				<LogicDemoField
					:for="startId"
					label="Start"
					:corners="['top-right']"
					:join="['left']"
					label-class="w-13"
					control-class="w-25"
					v-slot="{ controlClass }"
				>
					<IntegerInput :id="startId" v-model="start" :class="controlClass" />
				</LogicDemoField>
			</div>
			<div class="inline-flex max-w-full shrink-0">
				<LogicDemoField
					label="Internal"
					:corners="['bottom-left']"
					:join="['top']"
					label-class="w-17"
					control-class="w-25"
					v-slot="{ controlClass }"
				>
					<span :class="controlClass">{{ timer }}</span>
				</LogicDemoField>
				<LogicDemoField
					label="End"
					:corners="['bottom-right']"
					:join="['top', 'left']"
					label-class="w-13"
					control-class="w-25"
					v-slot="{ controlClass }"
				>
					<span :class="controlClass">{{ end }}</span>
				</LogicDemoField>
			</div>
		</div>
	</LogicDemoFrame>
</template>
