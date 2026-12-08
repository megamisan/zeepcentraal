import {
	defineComponent,
	h,
	onBeforeUnmount,
	onMounted,
	type PropType,
	ref,
	type Slots,
	type VNodeChild,
	watch,
} from 'vue'

import { UAlert } from '#components'
import type { useCssBlocked } from '~/composables/useCssBlocked'

// Written in full so that Tailwind generates them.
const maskClasses = {
	'@xl': '@max-xl/logic:flex',
} as const

type Options = {
	breakpoint: keyof typeof maskClasses
	message?: string
}

function renderAlert(slots: Slots, content: () => VNodeChild, tabindex: number | undefined) {
	return h(
		UAlert,
		{
			title: '',
			color: 'primary',
			variant: 'subtle',
			class: 'not-prose relative border @container/logic',
			'data-logic-frame': '',
			ui: { description: 'text-sm leading-6 text-toned' },
			tabindex,
		},
		{ description: () => [slots.intro?.(), content()] },
	)
}

function createLogicDemoFrame({ breakpoint, message }: Options) {
	return defineComponent({
		name: 'LogicDemoFrame',
		props: {
			cssBlocked: {
				type: Object as PropType<ReturnType<typeof useCssBlocked>>,
				required: true,
			},
		},
		setup(props, { slots }) {
			if (!props.cssBlocked) throw new Error('LogicDemoFrame requires cssBlocked')
			const content = ref<HTMLElement>()
			const maskMarker = ref<HTMLElement>()
			const pointers = new Map<number, Element>()

			function trackPointer(event: PointerEvent) {
				if (event.target instanceof Element) pointers.set(event.pointerId, event.target)
			}

			function forgetPointer(event: PointerEvent) {
				pointers.delete(event.pointerId)
			}

			watch(
				() => props.cssBlocked.blocked.value,
				(isBlocked) => {
					if (!isBlocked) return
					const active = document.activeElement
					if (active && content.value?.contains(active)) {
						;(active as HTMLElement | SVGElement).blur()
					}
					for (const [id, element] of pointers) {
						if (element.hasPointerCapture(id)) element.releasePointerCapture(id)
					}
					pointers.clear()
				},
				{ flush: 'sync' },
			)

			watch(
				() => [props.cssBlocked, maskMarker.value] as const,
				([cssBlocked, marker], _, onCleanup) => {
					if (!marker) return
					cssBlocked.observe(marker)
					onCleanup(() => cssBlocked.observe(null))
				},
				{ flush: 'post', immediate: true },
			)

			onMounted(() => {
				window.addEventListener('pointerup', forgetPointer)
				window.addEventListener('pointercancel', forgetPointer)
			})

			onBeforeUnmount(() => {
				window.removeEventListener('pointerup', forgetPointer)
				window.removeEventListener('pointercancel', forgetPointer)
			})

			function renderContent() {
				return h('div', { class: 'logic-screen-frame relative' }, [
					h(
						'div',
						{
							ref: content,
							inert: props.cssBlocked.blocked.value,
							'aria-hidden': props.cssBlocked.blocked.value ? 'true' : undefined,
							onPointerdownCapture: trackPointer,
						},
						slots.default?.(),
					),
					h(
						'div',
						{
							class: [
								'logic-screen-mask absolute inset-0 hidden items-start justify-center bg-black/60 p-4 text-center text-white touch-pan-y',
								maskClasses[breakpoint],
							],
						},
						[
							h('span', {
								ref: maskMarker,
								'aria-hidden': 'true',
								class: 'pointer-events-none absolute top-0 left-0 size-px',
							}),
							h(
								'p',
								{ class: 'sticky top-[50vh] rounded-lg bg-black/80 px-3 py-2' },
								[
									message ??
										'This screen is too small to interact with this demo. Use a wider window.',
									h(
										'span',
										{ class: 'mt-2 hidden lg:block' },
										'Collapsing the side menu may provide enough space to interact with this demo.',
									),
								],
							),
						],
					),
				])
			}

			return () =>
				renderAlert(slots, renderContent, props.cssBlocked.blocked.value ? undefined : 0)
		},
	})
}

export default defineComponent({
	name: 'LogicDemoFrame',
	setup(_, { slots }) {
		return () => renderAlert(slots, () => slots.default?.(), 0)
	},
})
export const LogicDemoFrameXl = createLogicDemoFrame({ breakpoint: '@xl' })
export const LogicDemoFrameSpace = createLogicDemoFrame({
	breakpoint: '@xl',
	message: 'This demo needs more space. Use a wider window.',
})
