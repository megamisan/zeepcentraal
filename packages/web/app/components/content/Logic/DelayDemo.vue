<script setup lang="ts">
import { ref, useId } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import { useLogicDemoInterval } from '~/composables/useLogicDemoInterval'

const input = ref<number>(0),
	output = ref<number>(0),
	queue = ref<number[]>([]),
	delay = 10,
	inputId = useId()
function delayTick(): void {
	if (queue.value.length === delay) {
		output.value = queue.value.shift() ?? 0
	} else {
		output.value = 0
	}
	queue.value.push(input.value)
}

useLogicDemoInterval(delayTick, { interval: 500 })
</script>

<template>
	<LogicDemoFrame>
		<p class="mb-2">
			In this demo, the delay is {{ delay }} ticks. Each tick lasts 0.5 seconds.
		</p>
		<div class="inline-flex max-w-full items-start">
			<LogicDemoField
				:for="inputId"
				label="Input"
				:corners="['top-left', 'bottom-left']"
				control-class="w-25"
				v-slot="{ controlClass }"
			>
				<IntegerInput :id="inputId" v-model="input" :class="controlClass" />
			</LogicDemoField>
			<LogicDemoField
				label="Output"
				:corners="['top-right', 'bottom-right']"
				:join="['left']"
				control-class="w-25"
				v-slot="{ controlClass }"
			>
				<span :class="controlClass">{{ output }}</span>
			</LogicDemoField>
		</div>
	</LogicDemoFrame>
</template>
