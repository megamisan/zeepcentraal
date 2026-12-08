<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import { LogicDemoFrameSpace } from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import { useCssBlocked } from '~/composables/useCssBlocked'

const cssBlocked = useCssBlocked()
const input = ref<number>(0),
	selector = ref<number>(0),
	output1 = computed(() => (selector.value === 1 ? input.value : 0)),
	output2 = computed(() => (selector.value === 2 ? input.value : 0)),
	output3 = computed(() => (selector.value === 3 ? input.value : 0)),
	output4 = computed(() => (selector.value === 4 ? input.value : 0)),
	inputId = useId(),
	selectorId = useId()
</script>

<template>
	<LogicDemoFrameSpace :css-blocked="cssBlocked" data-testid="demultiplexer-demo">
		<div class="overflow-x-clip">
			<div class="flex flex-row gap-2">
				<div class="flex flex-row pt-12 items-center">
					<LogicDemoField
						:for="inputId"
						label="Input"
						:corners="['top-left', 'bottom-left', 'top-right', 'bottom-right']"
						label-class="w-14"
						control-class="w-25"
						v-slot="{ controlClass }"
					>
						<IntegerInput :id="inputId" v-model="input" :class="controlClass" />
					</LogicDemoField>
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
							<title>Demultiplexer symbol</title>
							<path
								d="M74 70V6L26 37z"
								fill="none"
								stroke="currentColor"
								stroke-width="8"
								stroke-linejoin="round"
							/>
							<path
								d="M2 37h22zM76 9h22zm0 19h22zm0 19h22zm0 19h22zM50 2v16z"
								fill="none"
								stroke="currentColor"
								stroke-width="4"
								stroke-linejoin="round"
							/>
						</svg>
					</div>
				</div>
				<div class="pt-12">
					<div class="inline-flex max-w-full items-start flex-col">
						<LogicDemoField
							label="Output 1"
							:corners="['top-left', 'top-right']"
							label-class="w-19"
							control-class="w-25"
							v-slot="{ controlClass }"
						>
							<span :class="controlClass">{{ output1 }}</span>
						</LogicDemoField>
						<LogicDemoField
							label="Output 2"
							:join="['top']"
							label-class="w-19"
							control-class="w-25"
							v-slot="{ controlClass }"
						>
							<span :class="controlClass">{{ output2 }}</span>
						</LogicDemoField>
						<LogicDemoField
							label="Output 3"
							:join="['top']"
							label-class="w-19"
							control-class="w-25"
							v-slot="{ controlClass }"
						>
							<span :class="controlClass">{{ output3 }}</span>
						</LogicDemoField>
						<LogicDemoField
							label="Output 4"
							:corners="['bottom-left', 'bottom-right']"
							:join="['top']"
							label-class="w-19"
							control-class="w-25"
							v-slot="{ controlClass }"
						>
							<span :class="controlClass">{{ output4 }}</span>
						</LogicDemoField>
					</div>
				</div>
			</div>
		</div>
	</LogicDemoFrameSpace>
</template>
