<script setup lang="ts">
import { reactive, shallowRef, useId, watch } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import { useLogicDemoClock } from '~/composables/useLogicDemoClock'
import {
	type GuiWriterInputs,
	type GuiWriterState,
	guiWriterText,
	guiWriterTick,
} from '~/utils/guiWriterDemo'

const inputs = reactive<GuiWriterInputs>({ v1: 0, v2: 0, v3: 0, v4: 0, display: 0, clear: 0 })
const state = shallowRef<GuiWriterState>({
	text: guiWriterText(inputs),
	visible: false,
	previousClear: 0,
	clearPending: false,
})
const valuePorts = [
	[
		{
			key: 'v1',
			label: 'V1',
			id: useId(),
			corners: ['top-left'],
			join: [],
		},
		{
			key: 'v2',
			label: 'V2',
			id: useId(),
			corners: ['top-right'],
			join: ['left'],
		},
	],
	[
		{
			key: 'v3',
			label: 'V3',
			id: useId(),
			corners: ['bottom-left'],
			join: ['top'],
		},
		{
			key: 'v4',
			label: 'V4',
			id: useId(),
			corners: ['bottom-right'],
			join: ['top', 'left'],
		},
	],
] as const
const controlPorts = [
	{ key: 'display', label: 'D', id: useId() },
	{ key: 'clear', label: 'C', id: useId() },
] as const

const wake = useLogicDemoClock(() => {
	state.value = guiWriterTick(state.value, inputs)
	return state.value.clearPending
})
watch(() => [inputs.v1, inputs.v2, inputs.v3, inputs.v4, inputs.display, inputs.clear], wake, {
	flush: 'sync',
})
</script>

<template>
	<LogicDemoFrame>
		<p class="text-muted mb-3">
			Change the input signals to insert values into the fixed text. D writes the line while
			positive. C clears it on the next tick, but D writes it again if still positive. Inputs
			are sampled every 0.25 seconds.
		</p>
		<div class="flex flex-col gap-2" data-testid="gui-writer-ports">
			<div
				class="inline-flex max-w-full items-start flex-col"
				data-testid="gui-writer-values"
			>
				<div v-for="(row, rowIndex) in valuePorts" :key="rowIndex" class="flex max-w-full">
					<LogicDemoField
						v-for="port in row"
						:key="port.key"
						:for="port.id"
						:label="port.label"
						:corners="port.corners"
						:join="port.join"
						label-class="w-10"
						control-class="w-24"
						v-slot="{ controlClass }"
					>
						<IntegerInput
							:id="port.id"
							v-model="inputs[port.key]"
							:min="Number.MIN_SAFE_INTEGER"
							:max="Number.MAX_SAFE_INTEGER"
							:class="controlClass"
						/>
					</LogicDemoField>
				</div>
			</div>
			<div class="inline-flex max-w-full items-start" data-testid="gui-writer-controls">
				<LogicDemoField
					v-for="(port, portIndex) in controlPorts"
					:key="port.key"
					:for="port.id"
					:label="port.label"
					:corners="
						portIndex === 0
							? ['top-left', 'bottom-left']
							: ['top-right', 'bottom-right']
					"
					:join="portIndex === 0 ? [] : ['left']"
					label-class="w-8"
					control-class="w-12"
					v-slot="{ controlClass }"
				>
					<IntegerInput
						:id="port.id"
						v-model="inputs[port.key]"
						:min="Number.MIN_SAFE_INTEGER"
						:max="Number.MAX_SAFE_INTEGER"
						:class="controlClass"
					/>
				</LogicDemoField>
			</div>
		</div>
		<p class="mt-3">
			Text: <code>The quick brown fox: [value1] / [value2] / [value3] / [value4]</code>
		</p>
		<div class="mt-2 px-3 py-2 border border-gray bg-black rounded-lg break-words">
			<span
				data-testid="gui-writer-preview"
				:aria-hidden="!state.visible"
				:style="{ visibility: state.visible ? 'visible' : 'hidden' }"
				>{{ state.text }}</span
			>
		</div>
	</LogicDemoFrame>
</template>
