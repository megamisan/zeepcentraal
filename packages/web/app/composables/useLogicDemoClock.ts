import { onBeforeUnmount } from 'vue'

export function useLogicDemoClock(tick: () => boolean): () => void {
	let timer: ReturnType<typeof setTimeout> | undefined

	function run(): void {
		timer = undefined
		if (tick()) wake()
	}

	function wake(): void {
		if (timer === undefined) timer = setTimeout(run, 250)
	}

	onBeforeUnmount(() => {
		if (timer !== undefined) clearTimeout(timer)
	})
	return wake
}
