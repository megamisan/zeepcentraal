<script setup lang="ts">
import { onMounted, ref, useId, watchEffect } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'

const props = withDefaults(defineProps<{ cheese?: boolean }>(), { cheese: false })

const input = ref<number>(0),
	write = ref<number>(0),
	output = ref<number>(0),
	inputId = useId(),
	writeId = useId()

watchEffect(() => {
	const value = input.value
	if (write.value === 1) {
		output.value = value
		if (props.cheese) {
			sessionStorage.setItem('cheese_memory', value.toString())
		}
	}
})

onMounted(() => {
	if (props.cheese) {
		const current = sessionStorage.getItem('cheese_memory')
		if (current) {
			output.value = parseInt(current)
		}
	}
})
</script>

<template>
	<LogicDemoFrame>
		<div class="flex flex-col items-start">
			<div class="inline-flex max-w-full shrink-0">
				<LogicDemoField
					:for="inputId"
					label="Input"
					:corners="['top-left']"
					label-class="w-14"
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
			<LogicDemoField
				:for="writeId"
				label="Write"
				:corners="['bottom-left', 'bottom-right']"
				:join="['top']"
				label-class="w-14"
				control-class="w-25"
				v-slot="{ controlClass }"
			>
				<IntegerInput :id="writeId" v-model="write" :class="controlClass" />
			</LogicDemoField>
		</div>
	</LogicDemoFrame>
</template>
