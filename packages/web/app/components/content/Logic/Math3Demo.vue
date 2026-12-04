<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import Graphic2dInteractive from '~/components/utils/Graphic2dInteractive.vue'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import MathDemoOperationResult from '~/components/utils/MathDemoOperationResult.vue'
import { useInteractiveMathGraph } from '~/composables/useInteractiveMathGraph'
import { getOperator3, type Operator3Definition, operators3 } from '~/utils/mathComputations'

const operandA = ref<number>(0),
	operandB = ref<number>(0),
	operandC = ref<number>(0),
	operator = ref<number>(1),
	operatorDefinition = computed<Operator3Definition | undefined>(() =>
		getOperator3(operator.value),
	),
	output = computed<number>(
		() =>
			operatorDefinition.value?.execute(operandA.value, operandB.value, operandC.value) ?? 0,
	),
	inputAId = useId(),
	inputBId = useId(),
	inputCId = useId(),
	operatorGraphic = computed(() => {
		const graph = operatorDefinition.value?.graphic
		return graph ? graph(operandA.value, operandB.value, operandC.value) : undefined
	})

const { graphicContainer, graphic, currentPoint, format, selectPoint } = useInteractiveMathGraph({
	definition: operatorGraphic,
	selectedX: computed(() => operandC.value),
	onSelect: (x) => {
		operandC.value = x
	},
})
</script>

<template>
	<LogicDemoFrame>
		<p class="text-muted mb-3">
			This demo shows the result of each operation. All operations include an interactive
			graph.
		</p>
		<div class="flex flex-col gap-2">
			<div class="flex flex-col @2xl/logic:flex-row items-start gap-2">
				<div class="inline-flex flex-col @lg/logic:flex-row items-start">
					<div class="inline-flex max-w-full items-start flex-row">
						<LogicDemoField
							:for="inputAId"
							label="A"
							:corners="['top-left', 'min:bottom-left']"
							breakpoint="@lg"
							label-class="@max-lg/logic:w-8"
							control-class="w-30"
							v-slot="{ controlClass }"
						>
							<IntegerInput :id="inputAId" v-model="operandA" :class="controlClass" />
						</LogicDemoField>
						<LogicDemoField
							:for="inputBId"
							label="B"
							:corners="['max:top-right', 'max:bottom-right']"
							:join="['left']"
							breakpoint="@lg"
							label-class="@max-lg/logic:w-8"
							control-class="w-30"
							v-slot="{ controlClass }"
						>
							<IntegerInput :id="inputBId" v-model="operandB" :class="controlClass" />
						</LogicDemoField>
					</div>
					<div class="inline-flex max-w-full items-start flex-row">
						<LogicDemoField
							:for="inputCId"
							label="C ÷10k"
							:corners="['max:bottom-left', 'min:top-right', 'bottom-right']"
							:join="['max:top', 'min:left']"
							breakpoint="@lg"
							label-class="@max-lg/logic:w-[4.03125rem]"
							control-class="w-30"
							v-slot="{ controlClass }"
						>
							<IntegerInput :id="inputCId" v-model="operandC" :class="controlClass" />
						</LogicDemoField>
					</div>
				</div>
				<div
					v-if="
						operatorDefinition?.aMeaning ||
						operatorDefinition?.bMeaning ||
						operatorDefinition?.cMeaning
					"
					class="flex flex-row @max-2xl:gap-4 @2xl/logic:flex-col @2xl/logic:ms-2 @2xl/logic:self-center leading-none"
				>
					<p v-if="operatorDefinition?.aMeaning">A: {{ operatorDefinition.aMeaning }}</p>
					<p v-if="operatorDefinition?.bMeaning">B: {{ operatorDefinition.bMeaning }}</p>
					<p v-if="operatorDefinition?.cMeaning">C: {{ operatorDefinition.cMeaning }}</p>
				</div>
			</div>
			<MathDemoOperationResult
				v-model="operator"
				:operators="operators3"
				:result="output"
				:show-graphic-marker="false"
			/>
		</div>
		<div ref="graphicContainer">
			<p v-if="graphic">
				Hover over the graph to inspect a point. Click to set C to that point's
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
