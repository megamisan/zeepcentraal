import { onBeforeUnmount, onMounted, readonly, ref } from 'vue'

// Observe a nonzero-size marker shown by CSS when interaction should be blocked.
// This detects layout presence, not visibility or visual occlusion.
// `ready` is false until the marker has been measured, or when observation is cleared.
export function useCssBlocked() {
	const blocked = ref(true)
	const ready = ref(false)
	let element: Element | null = null
	let observer: ResizeObserver | undefined
	let mounted = false

	function update() {
		if (!element) return
		blocked.value = element.getClientRects().length > 0
		ready.value = true
	}

	function start() {
		if (!element) return
		observer = new ResizeObserver(update)
		observer.observe(element)
		update()
	}

	function observe(target: Element | null) {
		observer?.disconnect()
		observer = undefined
		element = target
		ready.value = false
		if (!target) blocked.value = true
		else if (mounted) start()
	}

	onMounted(() => {
		mounted = true
		start()
	})
	onBeforeUnmount(() => {
		observer?.disconnect()
		observer = undefined
		element = null
		mounted = false
	})

	return { blocked: readonly(blocked), ready: readonly(ready), observe }
}
