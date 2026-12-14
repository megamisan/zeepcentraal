<script setup lang="ts">
import { ref, useId } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import { useLogicDemoInterval } from '~/composables/useLogicDemoInterval'

const input = ref<number>(0),
	tick = ref<number>(0),
	inputId = useId()
let previous = 0

function updateTick() {
	const current = input.value
	if (current === 1 && previous === 0) {
		tick.value = 0
	} else {
		tick.value++
	}
	previous = current
}

useLogicDemoInterval(updateTick, { interval: 500 })
</script>

<template>
	<LogicDemoFrame>
		<p class="mb-2">
			In this demo, each tick lasts 0.5 seconds. The input is read on each tick.
		</p>
		<div
			class="flex @sm/logic:inline-flex @sm/logic:max-w-full items-start flex-col @sm/logic:flex-row"
		>
			<LogicDemoField
				:for="inputId"
				label="Reset"
				:corners="['top-left', 'max:top-right', 'min:bottom-left']"
				label-class="@max-sm/logic:w-24"
				control-class="w-25"
				v-slot="{ controlClass }"
			>
				<IntegerInput :id="inputId" v-model="input" :class="controlClass" />
			</LogicDemoField>
			<LogicDemoField
				label="Current tick"
				:corners="['max:bottom-left', 'min:top-right', 'bottom-right']"
				:join="['max:top', 'min:left']"
				label-class="@max-sm/logic:w-24"
				control-class="w-25"
				v-slot="{ controlClass }"
			>
				<span :class="controlClass">{{ tick }}</span>
			</LogicDemoField>
		</div>
	</LogicDemoFrame>
</template>
