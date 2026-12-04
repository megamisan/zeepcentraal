import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import type { ComputedRef } from 'vue'

import type { Graphic, GraphicDefinition, GraphicPointResult } from '~/utils/graphic2d'
import { buildGraphic } from '~/utils/mathComputations'

type UseInteractiveMathGraphOptions = {
	definition: ComputedRef<GraphicDefinition | undefined>
	selectedX: ComputedRef<number>
	onSelect: (x: number) => void
}

export function useInteractiveMathGraph({
	definition,
	selectedX,
	onSelect,
}: UseInteractiveMathGraphOptions) {
	const graphicContainer = useTemplateRef<HTMLElement>('graphicContainer'),
		graphicSize = ref<number>(300),
		graphic = computed<Graphic | undefined>(() => {
			const width = graphicSize.value
			const height = Math.floor(width * 0.8)
			return definition.value ? buildGraphic(definition.value, width, height) : undefined
		}),
		currentPoint = computed<GraphicPointResult | undefined>(
			() => graphic.value?.point(selectedX.value) ?? undefined,
		),
		numberFormat = shallowRef<Intl.NumberFormat>()

	function handleResize() {
		if (graphicContainer.value) {
			const rect = graphicContainer.value.getBoundingClientRect()
			graphicSize.value = Math.floor(rect.width)
		}
	}

	function format(n: number): string {
		return numberFormat.value?.format(n) ?? ''
	}

	function selectPoint(point: GraphicPointResult) {
		onSelect(point.value.x)
	}

	onMounted(() => {
		numberFormat.value = new Intl.NumberFormat(
			navigator.languages ?? navigator.language ?? 'en-US',
		)
		window.addEventListener('resize', handleResize)
		handleResize()
	})
	onBeforeUnmount(() => {
		window.removeEventListener('resize', handleResize)
	})

	return { graphicContainer, graphic, currentPoint, format, selectPoint }
}
