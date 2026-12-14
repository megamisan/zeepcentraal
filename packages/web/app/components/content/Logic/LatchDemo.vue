<script setup lang="ts">
import { ref, useId, watch } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'

const input = ref<number>(0),
	output = ref<number>(0),
	inputId = useId()

watch(
	() => input.value,
	(current, previous) => {
		if (current === 1 && previous === 0) {
			output.value = 1 - output.value
		}
	},
)
</script>

<template>
	<LogicDemoFrame>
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
				control-class="w-10"
				v-slot="{ controlClass }"
			>
				<span :class="controlClass">{{ output }}</span>
			</LogicDemoField>
		</div>
	</LogicDemoFrame>
</template>
