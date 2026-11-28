<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue'

import LogicDemoFrame from '~/components/common/LogicDemoFrame.ts'
import { useLogicDemoInterval } from '~/composables/useLogicDemoInterval'

const tick = ref<number>(0),
	numberFormat = shallowRef<Intl.NumberFormat>()
onMounted(() => {
	numberFormat.value = new Intl.NumberFormat(navigator.languages ?? navigator.language ?? 'en-US')
})
useLogicDemoInterval(() => tick.value++, { interval: 500 })
</script>

<template>
	<LogicDemoFrame>
		<p class="mb-2">In this demo, each tick lasts 0.5 seconds.</p>
		<div class="flex">
			<div class="flex flex-col rounded-md border border-primary">
				<div class="px-2 py-1 border-b border-primary bg-primary/20 font-bold">
					Current tick
				</div>
				<div class="px-2 py-1 bg-primary/10 text-right">
					{{ numberFormat?.format(tick) ?? tick }}
				</div>
			</div>
		</div>
	</LogicDemoFrame>
</template>
