<script setup lang="ts">
import { ref, useId, watch } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'

const increment = ref<number>(0),
	decrement = ref<number>(0),
	reset = ref<number>(0),
	output = ref<number>(0),
	incrementId = useId(),
	decrementId = useId(),
	resetId = useId()

watch(
	() => increment.value,
	(current, previous) => {
		if (current === 1 && previous === 0) {
			if (output.value === 10) {
				output.value = 0
			} else {
				output.value++
			}
		}
	},
)
watch(
	() => decrement.value,
	(current, previous) => {
		if (current === 1 && previous === 0) {
			if (output.value === -10) {
				output.value = 0
			} else {
				output.value--
			}
		}
	},
)
watch(
	() => reset.value,
	(current, previous) => {
		if (current === 1 && previous === 0) {
			output.value = 0
		}
	},
)
</script>

<template>
	<LogicDemoFrame>
		<p class="mb-2">In this demo, the minimum and maximum thresholds are -10 and 10.</p>
		<div class="flex flex-col items-start">
			<div class="inline-flex max-w-full shrink-0">
				<LogicDemoField
					:for="incrementId"
					label="Increment"
					:corners="['top-left']"
					label-class="w-22 @max-sm/logic:w-15 @max-sm/logic:truncate"
					control-class="w-25"
					v-slot="{ controlClass }"
				>
					<IntegerInput :id="incrementId" v-model="increment" :class="controlClass" />
				</LogicDemoField>
				<LogicDemoField
					label="Counter"
					:corners="['top-right', 'bottom-right']"
					:join="['left']"
					control-class="w-25"
					class="self-start"
					v-slot="{ controlClass }"
				>
					<span :class="controlClass">{{ output }}</span>
				</LogicDemoField>
			</div>
			<LogicDemoField
				:for="decrementId"
				label="Decrement"
				:join="['top']"
				label-class="w-22 @max-sm/logic:w-15 @max-sm/logic:truncate"
				control-class="w-25"
				v-slot="{ controlClass }"
			>
				<IntegerInput :id="decrementId" v-model="decrement" :class="controlClass" />
			</LogicDemoField>
			<LogicDemoField
				:for="resetId"
				label="Reset"
				:corners="['bottom-left', 'bottom-right']"
				:join="['top']"
				label-class="w-22 @max-sm/logic:w-15 @max-sm/logic:truncate"
				control-class="w-25"
				v-slot="{ controlClass }"
			>
				<IntegerInput :id="resetId" v-model="reset" :class="controlClass" />
			</LogicDemoField>
		</div>
	</LogicDemoFrame>
</template>
