<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'

const input = ref<number>(0),
	trigger = ref<number>(0),
	output = computed(() => {
		const value = input.value
		return trigger.value !== 0 ? value : 0
	}),
	inputId = useId(),
	triggerId = useId()
</script>

<template>
	<LogicDemoFrame>
		<div class="flex flex-col items-start">
			<div class="inline-flex max-w-full shrink-0">
				<LogicDemoField
					:for="inputId"
					label="Source"
					:corners="['top-left']"
					label-class="w-15"
					control-class="w-25"
					v-slot="{ controlClass }"
				>
					<IntegerInput :id="inputId" v-model="input" :class="controlClass" />
				</LogicDemoField>
				<LogicDemoField
					label="Drain"
					:corners="['top-right', 'bottom-right']"
					:join="['left']"
					control-class="w-25"
					v-slot="{ controlClass }"
				>
					<span :class="controlClass">{{ output }}</span>
				</LogicDemoField>
			</div>
			<LogicDemoField
				:for="triggerId"
				label="Gate"
				:corners="['bottom-left', 'bottom-right']"
				:join="['top']"
				label-class="w-15"
				control-class="w-25"
				v-slot="{ controlClass }"
			>
				<IntegerInput :id="triggerId" v-model="trigger" :class="controlClass" />
			</LogicDemoField>
		</div>
	</LogicDemoFrame>
</template>
