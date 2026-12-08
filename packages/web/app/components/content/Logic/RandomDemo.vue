<script setup lang="ts">
import { ref, useId, watch } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'

const trigger = ref<number>(0),
	max = ref<number>(100),
	generated = ref<number>(0),
	maxId = useId(),
	triggerId = useId()

watch(
	() => trigger.value,
	(current, prev) => {
		if (current === 1 && prev === 0) {
			const limit = max.value + 1
			const min = Math.min(0, limit)
			generated.value = Math.floor(Math.random() * Math.abs(limit) + min)
		}
	},
)
</script>

<template>
	<LogicDemoFrame>
		<p class="mb-2">
			In this demo, the minimum is set to 0. The block's minimum can be changed in its
			properties.
		</p>
		<div class="flex flex-col @sm/logic:flex-row items-start">
			<div class="inline-flex max-w-full items-start flex-wrap">
				<LogicDemoField
					:for="triggerId"
					label="Trigger"
					:corners="['top-left', 'min:bottom-left']"
					label-class="@max-sm/logic:w-16"
					control-class="w-25"
					v-slot="{ controlClass }"
				>
					<IntegerInput :id="triggerId" v-model="trigger" :class="controlClass" />
				</LogicDemoField>
				<LogicDemoField
					:for="maxId"
					label="Max"
					:corners="['max:top-right', 'max:bottom-right']"
					:join="['left']"
					control-class="w-25"
					v-slot="{ controlClass }"
				>
					<IntegerInput :id="maxId" v-model="max" :class="controlClass" />
				</LogicDemoField>
			</div>
			<LogicDemoField
				label="Result"
				:corners="['max:bottom-left', 'min:top-right', 'bottom-right']"
				:join="['max:top', 'min:left']"
				label-class="@max-sm/logic:w-16"
				control-class="w-25"
				v-slot="{ controlClass }"
			>
				<span :class="controlClass">{{ generated }}</span>
			</LogicDemoField>
		</div>
	</LogicDemoFrame>
</template>
