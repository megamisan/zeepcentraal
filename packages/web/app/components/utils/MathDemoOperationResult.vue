<script setup lang="ts">
import { useId } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import type { OperatorDefinitionBase } from '~/utils/mathComputations'

defineProps<{
	operators: readonly OperatorDefinitionBase[]
	result: number
	resultSuffix?: string
	showGraphicMarker: boolean
}>()
const operator = defineModel<number>({ required: true })
const operatorId = useId()
</script>

<template>
	<div class="flex">
		<LogicDemoField
			:for="operatorId"
			label="Operation"
			:corners="['top-left', 'top-right', 'bottom-left', 'bottom-right']"
			v-slot="{ controlClass }"
		>
			<select :id="operatorId" v-model.number="operator" :class="controlClass">
				<option v-for="item in operators" :key="item.index" :value="item.index">
					{{ item.label }} ({{ item.symbol }}){{
						showGraphicMarker && item.graphic ? ' *' : ''
					}}
				</option>
			</select>
		</LogicDemoField>
	</div>
	<div class="flex">
		<LogicDemoField
			:label="`R${resultSuffix ?? ''}`"
			:corners="['top-left', 'top-right', 'bottom-left', 'bottom-right']"
			control-class="w-30"
			v-slot="{ controlClass }"
		>
			<span :class="controlClass">{{ result }}</span>
		</LogicDemoField>
	</div>
</template>
