<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import Graphic2dInteractive from '~/components/utils/Graphic2dInteractive.vue'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import MathDemoOperationResult from '~/components/utils/MathDemoOperationResult.vue'
import { useInteractiveMathGraph } from '~/composables/useInteractiveMathGraph'
import {
	getOperator,
	operandAScaled,
	operandBScaled,
	type OperatorDefinition,
	operators,
	outputScaled,
	singleOperand,
} from '~/utils/mathComputations'

const operandA = ref<number>(0),
	operandB = ref<number>(0),
	operator = ref<number>(1),
	operatorDefinition = computed<OperatorDefinition | undefined>(() =>
		getOperator(operator.value),
	),
	scaled = computed(
		() => operandAScaled.includes(operator.value) || operandBScaled.includes(operator.value),
	),
	output = computed<number>(
		() => operatorDefinition.value?.execute(operandA.value, operandB.value) ?? 0,
	),
	inputAId = useId(),
	inputBId = useId(),
	operatorGraphic = computed(() => {
		const graph = operatorDefinition.value?.graphic
		return graph ? graph(operandA.value, operandB.value) : undefined
	})

const { graphicContainer, graphic, currentPoint, format, selectPoint } = useInteractiveMathGraph({
	definition: operatorGraphic,
	selectedX: computed(() => operandA.value),
	onSelect: (x) => {
		operandA.value = x
	},
})
</script>

<template>
	<LogicDemoFrame>
		<p class="text-muted mb-3">
			This demo shows the result of each operation. Operations marked with
			<code>*</code> include an interactive graph.
		</p>
		<div class="flex flex-col gap-2">
			<div class="flex flex-col @md/logic:flex-row items-start gap-2">
				<div
					class="inline-flex max-w-full items-start"
					:class="scaled ? 'flex-col @sm/logic:flex-row' : ''"
				>
					<LogicDemoField
						:for="inputAId"
						:label="operandAScaled.includes(operator) ? 'A ÷10k' : 'A'"
						:corners="
							scaled
								? ['top-left', 'max:top-right', 'min:top-left', 'min:bottom-left']
								: ['top-left', 'bottom-left']
						"
						:label-class="
							operandAScaled.includes(operator) || operandBScaled.includes(operator)
								? '@max-sm/logic:w-15'
								: ''
						"
						control-class="w-30"
						v-slot="{ controlClass }"
					>
						<IntegerInput :id="inputAId" v-model="operandA" :class="controlClass" />
					</LogicDemoField>
					<LogicDemoField
						:for="inputBId"
						:label="operandBScaled.includes(operator) ? 'B ÷10k' : 'B'"
						:corners="
							scaled
								? [
										'max:bottom-left',
										'bottom-right',
										'min:top-right',
										'min:bottom-right',
									]
								: ['top-right', 'bottom-right']
						"
						:join="scaled ? ['max:top', 'min:left'] : ['left']"
						:label-class="`${singleOperand.includes(operator) ? 'text-muted' : ''} ${
							operandAScaled.includes(operator) || operandBScaled.includes(operator)
								? '@max-sm/logic:w-15'
								: ''
						}`"
						control-class="w-30 bg-black disabled:text-muted disabled:bg-gray"
						v-slot="{ controlClass }"
					>
						<IntegerInput
							:id="inputBId"
							v-model="operandB"
							:class="controlClass"
							:disabled="singleOperand.includes(operator)"
						/>
					</LogicDemoField>
				</div>
				<div
					v-if="operatorDefinition?.aMeaning || operatorDefinition?.bMeaning"
					class="flex flex-row @md/logic:flex-col @md/logic:ms-2 @md/logic:self-center leading-none"
				>
					<p v-if="operatorDefinition?.aMeaning">A: {{ operatorDefinition.aMeaning }}</p>
					<p v-if="operatorDefinition?.bMeaning">B: {{ operatorDefinition.bMeaning }}</p>
				</div>
			</div>
			<MathDemoOperationResult
				v-model="operator"
				:operators="operators"
				:result="output"
				:show-graphic-marker="true"
				:result-suffix="outputScaled.includes(operator) ? '×10k' : ''"
			/>
		</div>
		<div ref="graphicContainer">
			<p v-if="graphic">
				Hover over the graph to inspect a point. Click to set A to that point's
				x-coordinate.
			</p>
			<Graphic2dInteractive
				v-if="graphic"
				:graphic="graphic"
				:current-point="currentPoint"
				:format="format"
				@select="selectPoint"
			/>
		</div>
	</LogicDemoFrame>
</template>
