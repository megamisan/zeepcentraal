<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'

const invert = ref<boolean>(false),
	input = ref<number>(0),
	output = computed(() => (input.value > 0 !== invert.value ? 1 : 0)),
	inputId = useId()
</script>

<template>
	<LogicDemoFrame>
		<div class="flex flex-col @sm/logic:flex-row gap-2 items-start">
			<div class="inline-flex max-w-full items-start gap-y-2">
				<LogicDemoField
					:for="inputId"
					label="Input"
					:corners="['top-left', 'bottom-left']"
					control-class="w-30"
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
			<label class="@sm/logic:self-center">
				<input type="checkbox" v-model="invert" /><span class="inline-block ps-1"
					>Invert</span
				>
			</label>
		</div>
	</LogicDemoFrame>
</template>
