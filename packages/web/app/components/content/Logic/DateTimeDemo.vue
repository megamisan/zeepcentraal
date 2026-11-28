<script setup lang="ts">
import { onMounted, ref } from 'vue'

import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import { useLogicDemoInterval } from '~/composables/useLogicDemoInterval'

const date = ref<{ Y: string; M: string; D: string; h: string; m: string; s: string }>({
		Y: '0',
		M: '0',
		D: '0',
		h: '0',
		m: '0',
		s: '0',
	}),
	useUtc = ref<boolean>(false)
let numberFormat: Intl.NumberFormat | undefined

function updateDateTime() {
	const now = new Date()
	const utc = useUtc.value
	date.value = {
		Y: numberFormat?.format(utc ? now.getUTCFullYear() : now.getFullYear()) ?? '0',
		M: numberFormat?.format((utc ? now.getUTCMonth() : now.getMonth()) + 1) ?? '0',
		D: numberFormat?.format(utc ? now.getUTCDate() : now.getDate()) ?? '0',
		h: numberFormat?.format(utc ? now.getUTCHours() : now.getHours()) ?? '0',
		m: numberFormat?.format(utc ? now.getUTCMinutes() : now.getMinutes()) ?? '0',
		s: numberFormat?.format(utc ? now.getUTCSeconds() : now.getSeconds()) ?? '0',
	}
}

onMounted(() => {
	numberFormat = Intl.NumberFormat(navigator.languages ?? navigator.language ?? 'en-US', {
		minimumIntegerDigits: 2,
		useGrouping: false,
	})
	updateDateTime()
})
useLogicDemoInterval(updateDateTime, { interval: 1000 })
</script>

<template>
	<LogicDemoFrame>
		<div class="flex flex-row gap-2">
			<div class="flex flex-col rounded-md border border-primary">
				<div class="px-2 py-1 border-b border-primary bg-primary/20 font-bold">
					Current date
				</div>
				<div class="px-2 py-1 bg-primary/10 w-32">
					<span>{{ date.Y }}</span>
					<span class="ng-gray-800">/</span>
					<span>{{ date.M }}</span>
					<span class="ng-gray-800">/</span>
					<span>{{ date.D }}</span>
					<span class="ng-gray-800">&nbsp;</span>
					<span>{{ date.h }}</span>
					<span class="ng-gray-800">:</span>
					<span>{{ date.m }}</span>
					<span class="ng-gray-800">:</span>
					<span>{{ date.s }}</span>
				</div>
			</div>
			<label>
				<input type="checkbox" v-model="useUtc" /><span class="inline-block ps-1"
					>UTC Time</span
				>
			</label>
		</div>
	</LogicDemoFrame>
</template>
