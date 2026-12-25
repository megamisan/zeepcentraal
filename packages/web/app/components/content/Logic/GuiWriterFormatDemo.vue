<script setup lang="ts">
import { computed, onMounted, shallowRef, useId, watch } from 'vue'

import LogicDemoField from '~/components/common/LogicDemoField.ts'
import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import {
	formatGuiWriterValue,
	type GuiWriterFormat,
	maxGuiWriterTimeTicks,
} from '~/utils/guiWriterFormats'

const samples: Record<GuiWriterFormat, number> = {
	raw: 123,
	hexrgb: 16755200,
	hex: 42,
	rgb: 255128064,
	rgba: 255128064128,
	hsv: 120255255,
	hsva: 300255255128,
	div100: 12345,
	div10000: 12345,
	unicode: 9786,
	pad3: 7,
	sign: 42,
	time: 900,
}
const formats: GuiWriterFormat[] = [
	'raw',
	'hexrgb',
	'hex',
	'rgb',
	'rgba',
	'hsv',
	'hsva',
	'div100',
	'div10000',
	'unicode',
	'pad3',
	'sign',
	'time',
]
const selected = shallowRef<GuiWriterFormat>('raw')
const value = shallowRef(samples.raw)
const ready = shallowRef(false)
const valueId = useId()
const formatId = useId()
const timeLimit = computed(() =>
	selected.value === 'time' ? maxGuiWriterTimeTicks : Number.MAX_SAFE_INTEGER,
)
const result = computed(() => formatGuiWriterValue(value.value, selected.value))
const placeholder = computed(() =>
	selected.value === 'raw' ? '[value1]' : `[value1:${selected.value}]`,
)
const color = computed(() => {
	if (!result.value || !['hexrgb', 'rgb', 'rgba', 'hsv', 'hsva'].includes(selected.value))
		return undefined
	return `#${result.value}`
})

watch(
	selected,
	(format) => {
		value.value = samples[format]
	},
	{ flush: 'sync' },
)
onMounted(() => {
	ready.value = true
})
</script>

<template>
	<LogicDemoFrame data-testid="gui-writer-format-demo">
		<p class="text-muted mb-3">
			Choose a format and change the signal to see its replacement. This demo accepts integers
			within JavaScript's safe integer range.
		</p>
		<div class="flex items-start flex-col" data-testid="gui-writer-format-ports">
			<div
				class="flex max-w-full flex-col @sm/logic:inline-flex @sm/logic:flex-row"
				data-testid="gui-writer-format-inputs"
			>
				<LogicDemoField
					:for="formatId"
					label="Format"
					:corners="['top-left', 'max:top-right']"
					label-class="w-16"
					control-class="w-30"
					v-slot="{ controlClass }"
				>
					<select
						:id="formatId"
						v-model="selected"
						:disabled="!ready"
						:title="selected"
						:class="controlClass"
					>
						<option v-for="format in formats" :key="format" :value="format">
							{{ format }}
						</option>
					</select>
				</LogicDemoField>
				<LogicDemoField
					:for="valueId"
					label="V1"
					:corners="['min:top-right', 'min:bottom-right']"
					:join="['max:top', 'min:left']"
					label-class="@max-sm/logic:w-16"
					control-class="w-30"
					v-slot="{ controlClass }"
				>
					<IntegerInput
						:id="valueId"
						v-model="value"
						:disabled="!ready"
						:min="Number.MIN_SAFE_INTEGER"
						:max="timeLimit"
						:class="controlClass"
					/>
				</LogicDemoField>
			</div>
			<div
				class="flex flex-col items-start gap-2 @sm/logic:flex-row"
				data-testid="gui-writer-format-result"
			>
				<LogicDemoField
					label="Result"
					:corners="['bottom-left', 'bottom-right']"
					:join="['top']"
					label-class="w-16"
					control-class="w-30 flex items-center gap-2"
					v-slot="{ controlClass }"
				>
					<output aria-label="Formatted result" :class="controlClass">
						<span>{{ result }}</span>
						<span
							v-if="color"
							role="img"
							aria-label="Color preview"
							class="size-5 border border-gray"
							:style="{ backgroundColor: color }"
						/>
					</output>
				</LogicDemoField>
				<div
					class="text-xs leading-4"
					data-testid="gui-writer-format-note"
					aria-live="polite"
				>
					<span class="py-2" v-if="selected === 'time'"
						>Negative values are displayed as zero.</span
					>
					<span class="py-2" v-else-if="selected === 'unicode' && result === ''"
						>This signal is not a valid Unicode scalar value.</span
					>
				</div>
			</div>
		</div>
		<p class="mt-3">
			Placeholder:
			<code data-testid="gui-writer-format-placeholder">{{ placeholder }}</code>
		</p>
	</LogicDemoFrame>
</template>
