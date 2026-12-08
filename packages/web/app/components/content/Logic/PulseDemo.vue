<script setup lang="ts">
import { useElementVisibility, useFocusWithin } from '@vueuse/core'
import { computed, ref, shallowRef, useId, useTemplateRef } from 'vue'

import { LogicDemoFrameSpace } from '~/components/common/LogicDemoFrame.ts'
import IntegerInput from '~/components/utils/IntegerInput.vue'
import { useCssBlocked } from '~/composables/useCssBlocked'
import { useLogicDemoInterval } from '~/composables/useLogicDemoInterval'

const cssBlocked = useCssBlocked()
const input = ref<number>(0),
	previous = ref<number>(0),
	outputRise = ref<number>(0),
	outputFall = ref<number>(0),
	outputAnyrise = ref<number>(0),
	outputAnyfall = ref<number>(0),
	outputIncrement = ref<number>(0),
	outputDecrement = ref<number>(0),
	inputId = useId()
const history = shallowRef<number[][]>(Array.from({ length: 60 }, () => [0, 0, 0, 0, 0, 0]))
const graphs = computed(() =>
	['Rise', 'Fall', 'Anyrise', 'Anyfall', 'Increment', 'Decrement'].map((name, index) => ({
		name,
		path: history.value
			.map((sample, tick) => {
				const y = sample[index] === 1 ? 4 : 20
				return tick === 0 ? `M0 ${y} H10` : `V${y} H${(tick + 1) * 10}`
			})
			.join(' '),
	})),
)
const demoContent = useTemplateRef<HTMLDivElement>('demoContent')
const containerVisible = useElementVisibility(demoContent, { initialValue: true })
const inputCell = useTemplateRef<HTMLTableCellElement>('inputCell')
const { focused: inputFocused } = useFocusWithin(inputCell)

function tick() {
	const pre = previous.value,
		cur = input.value
	previous.value = input.value
	outputRise.value = pre === 0 && cur === 1 ? 1 : 0
	outputFall.value = pre === 1 && cur === 0 ? 1 : 0
	outputAnyrise.value = cur - pre >= 1 ? 1 : 0
	outputAnyfall.value = cur - pre <= -1 ? 1 : 0
	outputIncrement.value = cur - pre === 1 ? 1 : 0
	outputDecrement.value = cur - pre === -1 ? 1 : 0
	history.value = [
		...history.value.slice(-59),
		[
			outputRise.value,
			outputFall.value,
			outputAnyrise.value,
			outputAnyfall.value,
			outputIncrement.value,
			outputDecrement.value,
		],
	]
}

useLogicDemoInterval(tick, {
	interval: 500,
	active: () => containerVisible.value || inputFocused.value,
})
</script>

<template>
	<LogicDemoFrameSpace :css-blocked="cssBlocked" data-testid="pulse-demo">
		<template #intro>
			<p class="mb-2">
				In this demo, each tick lasts 0.5 seconds. Updates pause when the demo is off-screen
				unless the input is focused.
			</p>
		</template>
		<div class="overflow-x-clip">
			<div ref="demoContent">
				<table class="w-full border-separate border-spacing-0 rounded-md">
					<thead class="bg-muted">
						<tr
							class="[&:first-child>th:first-child]:rounded-ss-md [&:first-child>th:last-child]:rounded-se-md [&:last-child>td:first-child]:rounded-es-md [&:last-child>td:last-child]:rounded-ee-md"
						>
							<th
								scope="col"
								class="py-3 px-4 font-semibold text-sm border-e border-b first:border-s border-t border-muted text-start"
							>
								<label :for="inputId">Input</label>
							</th>
							<th
								scope="col"
								class="py-3 px-4 font-semibold text-sm border-e border-b first:border-s border-t border-muted text-start"
							>
								Rise
							</th>
							<th
								scope="col"
								class="py-3 px-4 font-semibold text-sm border-e border-b first:border-s border-t border-muted text-start"
							>
								Fall
							</th>
							<th
								scope="col"
								class="py-3 px-4 font-semibold text-sm border-e border-b first:border-s border-t border-muted text-start"
							>
								Anyrise
							</th>
							<th
								scope="col"
								class="py-3 px-4 font-semibold text-sm border-e border-b first:border-s border-t border-muted text-start"
							>
								Anyfall
							</th>
							<th
								scope="col"
								class="py-3 px-4 font-semibold text-sm border-e border-b first:border-s border-t border-muted text-start"
							>
								Increment
							</th>
							<th
								scope="col"
								class="py-3 px-4 font-semibold text-sm border-e border-b first:border-s border-t border-muted text-start"
							>
								Decrement
							</th>
						</tr>
					</thead>
					<tbody>
						<tr
							class="[&:first-child>th:first-child]:rounded-ss-md [&:first-child>th:last-child]:rounded-se-md [&:last-child>td:first-child]:rounded-es-md [&:last-child>td:last-child]:rounded-ee-md"
						>
							<td
								ref="inputCell"
								class="py-1 px-1 text-sm align-top border-e border-b first:border-s border-muted [&_code]:text-xs/5 [&_p]:my-0 [&_p]:leading-6 [&_ul]:my-0 [&_ol]:my-0 [&_ul]:ps-4.5 [&_ol]:ps-4.5 [&_li]:leading-6 [&_li]:my-0.5 text-start"
							>
								<IntegerInput
									:id="inputId"
									v-model="input"
									class="block px-3 py-2 border border-gray bg-black rounded-lg focus:relative focus:z-10 w-25"
								/>
							</td>
							<td
								class="py-3 px-4 text-sm align-top border-e border-b first:border-s border-muted [&_code]:text-xs/5 [&_p]:my-0 [&_p]:leading-6 [&_ul]:my-0 [&_ol]:my-0 [&_ul]:ps-4.5 [&_ol]:ps-4.5 [&_li]:leading-6 [&_li]:my-0.5 text-end"
							>
								{{ outputRise }}
							</td>
							<td
								class="py-3 px-4 text-sm align-top border-e border-b first:border-s border-muted [&_code]:text-xs/5 [&_p]:my-0 [&_p]:leading-6 [&_ul]:my-0 [&_ol]:my-0 [&_ul]:ps-4.5 [&_ol]:ps-4.5 [&_li]:leading-6 [&_li]:my-0.5 text-end"
							>
								{{ outputFall }}
							</td>
							<td
								class="py-3 px-4 text-sm align-top border-e border-b first:border-s border-muted [&_code]:text-xs/5 [&_p]:my-0 [&_p]:leading-6 [&_ul]:my-0 [&_ol]:my-0 [&_ul]:ps-4.5 [&_ol]:ps-4.5 [&_li]:leading-6 [&_li]:my-0.5 text-end"
							>
								{{ outputAnyrise }}
							</td>
							<td
								class="py-3 px-4 text-sm align-top border-e border-b first:border-s border-muted [&_code]:text-xs/5 [&_p]:my-0 [&_p]:leading-6 [&_ul]:my-0 [&_ol]:my-0 [&_ul]:ps-4.5 [&_ol]:ps-4.5 [&_li]:leading-6 [&_li]:my-0.5 text-end"
							>
								{{ outputAnyfall }}
							</td>
							<td
								class="py-3 px-4 text-sm align-top border-e border-b first:border-s border-muted [&_code]:text-xs/5 [&_p]:my-0 [&_p]:leading-6 [&_ul]:my-0 [&_ol]:my-0 [&_ul]:ps-4.5 [&_ol]:ps-4.5 [&_li]:leading-6 [&_li]:my-0.5 text-end"
							>
								{{ outputIncrement }}
							</td>
							<td
								class="py-3 px-4 text-sm align-top border-e border-b first:border-s border-muted [&_code]:text-xs/5 [&_p]:my-0 [&_p]:leading-6 [&_ul]:my-0 [&_ol]:my-0 [&_ul]:ps-4.5 [&_ol]:ps-4.5 [&_li]:leading-6 [&_li]:my-0.5 text-end"
							>
								{{ outputDecrement }}
							</td>
						</tr>
					</tbody>
				</table>
				<p class="mt-4 text-xs">Output history: one segment per tick, up to 30 seconds.</p>
				<div class="mt-2 space-y-2">
					<div v-for="graph in graphs" :key="graph.name" class="flex items-center gap-2">
						<span class="w-20 shrink-0 text-sm">{{ graph.name }}</span>
						<span
							class="flex h-8 flex-col justify-between text-xs leading-none"
							aria-hidden="true"
							><span>1</span><span>0</span></span
						>
						<svg
							:data-testid="`pulse-history-${graph.name.toLowerCase()}`"
							class="h-8 min-w-0 flex-1 text-primary"
							viewBox="0 0 600 24"
							preserveAspectRatio="none"
							aria-hidden="true"
						>
							<path
								:d="graph.path"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								vector-effect="non-scaling-stroke"
							/>
						</svg>
					</div>
				</div>
			</div>
		</div>
	</LogicDemoFrameSpace>
</template>
