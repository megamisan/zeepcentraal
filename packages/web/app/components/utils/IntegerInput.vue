<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
	defineProps<{
		min?: number
		max?: number
		step?: number
		fastStep?: number
		intermediateStep?: number
		extraFastStep?: number
		clampOnBlur?: boolean
	}>(),
	{
		step: 1,
		fastStep: 10,
	},
)
const model = defineModel<number>({ required: true })
const bounds = computed(() => {
	const min = props.min === undefined ? undefined : Math.ceil(props.min)
	const max = props.max === undefined ? undefined : Math.floor(props.max)
	if (
		(min !== undefined && !Number.isFinite(min)) ||
		(max !== undefined && !Number.isFinite(max)) ||
		(min !== undefined && max !== undefined && min > max)
	) {
		throw new RangeError('IntegerInput requires valid bounds containing at least one integer')
	}
	return { min, max }
})

function setValue(input: HTMLInputElement, value: number) {
	const rounded = Math.round(value)
	const bounded = Math.max(
		bounds.value.min ?? -Infinity,
		Math.min(bounds.value.max ?? Infinity, rounded),
	)
	if (!Number.isFinite(bounded)) throw new RangeError('IntegerInput value must be finite')
	if (input.valueAsNumber !== bounded) input.value = String(bounded)
	model.value = bounded
}

function update(event: Event) {
	const input = event.currentTarget as HTMLInputElement
	if (Number.isFinite(input.valueAsNumber)) {
		if (props.clampOnBlur) model.value = Math.round(input.valueAsNumber)
		else setValue(input, input.valueAsNumber)
	}
}

function restore(event: Event) {
	const input = event.currentTarget as HTMLInputElement
	if (!Number.isFinite(input.valueAsNumber)) {
		if (props.clampOnBlur) setValue(input, model.value)
		else input.value = String(model.value)
	} else if (props.clampOnBlur) setValue(input, input.valueAsNumber)
}

const intermediateStep = computed(() => {
	if (props.intermediateStep !== undefined) return props.intermediateStep
	const magnitude = 10 ** Math.floor(Math.log10(Math.sqrt(props.step * props.fastStep)))
	// Round the geometric midpoint to the nearest 1, 2 or 5 times a power of ten.
	const midpointSquared = (props.step / magnitude) * (props.fastStep / magnitude)
	const factor =
		midpointSquared < 2 ? 1 : midpointSquared < 10 ? 2 : midpointSquared < 50 ? 5 : 10
	return Math.max(
		Math.min(props.step, props.fastStep),
		Math.min(Math.max(props.step, props.fastStep), Math.round(factor * magnitude)),
	)
})
const extraFastStep = computed(() => props.extraFastStep ?? props.fastStep ** 2)

function step(event: KeyboardEvent, direction: number, intermediate = false) {
	const input = event.currentTarget as HTMLInputElement
	if (input.readOnly || input.disabled) return
	if (!Number.isSafeInteger(props.step) || props.step <= 0) {
		throw new RangeError('IntegerInput step must be a positive safe integer')
	}
	if (!Number.isSafeInteger(props.fastStep) || props.fastStep <= 0) {
		throw new RangeError('IntegerInput fastStep must be a positive safe integer')
	}
	const amount = intermediate
		? intermediateStep.value
		: event.ctrlKey
			? extraFastStep.value
			: props.fastStep
	if (!Number.isSafeInteger(amount) || amount <= 0) {
		throw new RangeError('IntegerInput step must be a positive safe integer')
	}
	event.preventDefault()
	setValue(input, model.value + direction * amount)
}
</script>

<template>
	<input
		type="number"
		:step="props.step"
		inputmode="numeric"
		:min="bounds.min"
		:max="bounds.max"
		:value="model"
		:title="`Ctrl+Up/Down: ${intermediateStep}; Page Up/Down: ${fastStep}; Ctrl+Page Up/Down: ${extraFastStep}.`"
		@input="update"
		@blur="restore"
		@keydown.up.ctrl="step($event, 1, true)"
		@keydown.down.ctrl="step($event, -1, true)"
		@keydown.page-up="step($event, 1)"
		@keydown.page-down="step($event, -1)"
	/>
</template>
