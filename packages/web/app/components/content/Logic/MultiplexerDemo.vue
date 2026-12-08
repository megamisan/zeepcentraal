<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import { LogicDemoFrameSpace } from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import { useCssBlocked } from '~/composables/useCssBlocked'

const cssBlocked = useCssBlocked()
const input1 = ref<number>(0),
	input2 = ref<number>(0),
	input3 = ref<number>(0),
	input4 = ref<number>(0),
	selector = ref<number>(0),
	output = computed(() => {
		const values = [input1.value, input2.value, input3.value, input4.value]
		const selected = selector.value - 1
		return selected >= 0 && selected < values.length ? values[selected] : 0
	}),
	input1Id = useId(),
	input2Id = useId(),
	input3Id = useId(),
	input4Id = useId(),
	selectorId = useId()
</script>

<template>
	<LogicDemoFrameSpace :css-blocked="cssBlocked" data-testid="multiplexer-demo">
		<div class="overflow-x-clip">
			<div class="flex flex-row gap-2">
				<div class="pt-12">
					<div class="inline-flex max-w-full items-start flex-col">
						<LogicDemoField
							:for="input1Id"
							label="Input 1"
							:corners="['top-left', 'top-right']"
							label-class="w-16"
							control-class="w-25"
							v-slot="{ controlClass }"
						>
							<IntegerInput :id="input1Id" v-model="input1" :class="controlClass" />
						</LogicDemoField>
						<LogicDemoField
							:for="input2Id"
							label="Input 2"
							:join="['top']"
							label-class="w-16"
							control-class="w-25"
							v-slot="{ controlClass }"
						>
							<IntegerInput :id="input2Id" v-model="input2" :class="controlClass" />
						</LogicDemoField>
						<LogicDemoField
							:for="input3Id"
							label="Input 3"
							:join="['top']"
							label-class="w-16"
							control-class="w-25"
							v-slot="{ controlClass }"
						>
							<IntegerInput :id="input3Id" v-model="input3" :class="controlClass" />
						</LogicDemoField>
						<LogicDemoField
							:for="input4Id"
							label="Input 4"
							:corners="['bottom-left', 'bottom-right']"
							:join="['top']"
							label-class="w-16"
							control-class="w-25"
							v-slot="{ controlClass }"
						>
							<IntegerInput :id="input4Id" v-model="input4" :class="controlClass" />
						</LogicDemoField>
					</div>
				</div>
				<div class="flex flex-col items-center">
					<LogicDemoField
						:for="selectorId"
						label="Selector"
						:corners="['top-left', 'bottom-left', 'top-right', 'bottom-right']"
						label-class="w-18"
						control-class="w-25"
						class="mb-2"
						v-slot="{ controlClass }"
					>
						<IntegerInput :id="selectorId" v-model="selector" :class="controlClass" />
					</LogicDemoField>
					<div>
						<svg
							class="w-[214px]"
							viewBox="0 0 100 76"
							fill="none"
							xmlns="http://www.w3.org/2000/svg"
						>
							<title>Multiplexer symbol</title>
							<path
								d="M26 70V6L74 37z"
								fill="none"
								stroke="currentColor"
								stroke-width="8"
								stroke-linejoin="round"
							/>
							<path
								d="M76 37h22zM2 9h22zm0 19h22zm0 19h22zm0 19h22zM50 2v16z"
								fill="none"
								stroke="currentColor"
								stroke-width="4"
								stroke-linejoin="round"
							/>
						</svg>
					</div>
				</div>
				<div class="flex flex-row pt-12 items-center">
					<LogicDemoField
						label="Output"
						:corners="['top-left', 'bottom-left', 'top-right', 'bottom-right']"
						label-class="w-16"
						control-class="w-25"
						v-slot="{ controlClass }"
					>
						<span :class="controlClass">{{ output }}</span>
					</LogicDemoField>
				</div>
			</div>
		</div>
	</LogicDemoFrameSpace>
</template>
