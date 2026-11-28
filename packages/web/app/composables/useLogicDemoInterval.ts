import { useIntervalFn } from '@vueuse/core'
import { type MaybeRefOrGetter, toValue, watch } from 'vue'

export interface LogicDemoIntervalOptions {
	active?: MaybeRefOrGetter<boolean>
	interval?: MaybeRefOrGetter<number>
}

export function useLogicDemoInterval(
	tick: () => void,
	{ active = true, interval = 500 }: LogicDemoIntervalOptions = {},
) {
	const controller = useIntervalFn(tick, interval, { immediate: false })

	watch(
		() => toValue(active),
		(running) => {
			if (running) controller.resume()
			else controller.pause()
		},
		{ immediate: true },
	)

	watch(
		() => toValue(interval),
		() => {
			controller.pause()
			if (toValue(active)) controller.resume()
		},
		{ flush: 'sync' },
	)

	return controller
}
