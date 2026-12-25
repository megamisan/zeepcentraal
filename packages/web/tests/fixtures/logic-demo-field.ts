import { createApp, h, ref } from 'vue'

import '../../app/assets/css/tailwind.css'
import LogicDemoField from '../../app/components/common/LogicDemoField'

type Props = InstanceType<typeof LogicDemoField>['$props']

function field(
	name: string,
	corners: Props['corners'],
	join: Props['join'] = [],
	breakpoint?: Props['breakpoint'],
) {
	return h(
		LogicDemoField,
		{
			label: name,
			corners,
			join,
			...(breakpoint === undefined ? {} : { breakpoint }),
			labelClass: 'w-16',
			controlClass: 'w-20',
			'data-testid': name,
		},
		{
			default: ({ controlClass }: { controlClass: string[] }) =>
				h('span', { class: controlClass }, name),
		},
	)
}

function row(...fields: ReturnType<typeof field>[]) {
	return h('div', { class: 'flex' }, fields)
}

function responsive(name: string, breakpoint: '@md' | '@lg' | '@xl') {
	const widths = {
		'@md': '@md/logic:flex-row',
		'@lg': '@lg/logic:flex-row',
		'@xl': '@xl/logic:flex-row',
	}
	return h(
		'section',
		{ 'data-testid': name, class: `flex flex-col ${widths[breakpoint]} items-start` },
		[
			row(
				field(`${name}-a`, ['top-left', 'min:bottom-left'], [], breakpoint),
				field(`${name}-b`, ['max:top-right', 'max:bottom-right'], ['left'], breakpoint),
			),
			row(
				field(
					`${name}-c`,
					['max:bottom-left', 'min:top-right', 'bottom-right'],
					['max:top', 'min:left'],
					breakpoint,
				),
			),
		],
	)
}

createApp({
	setup() {
		const changed = ref(false)
		return () =>
			h('main', { class: '@container/logic', 'data-logic-frame': '' }, [
				h('section', { 'data-testid': 'single' }, [
					field('single-field', ['top-left', 'top-right', 'bottom-left', 'bottom-right']),
				]),
				h('section', { 'data-testid': 'pair' }, [
					row(
						field('pair-a', ['top-left', 'bottom-left']),
						field('pair-b', ['top-right', 'bottom-right'], ['left']),
					),
				]),
				h('section', { 'data-testid': 'square' }, [
					row(
						field('square-a', ['top-left']),
						field('square-b', ['top-right'], ['left']),
					),
					row(
						field('square-c', ['bottom-left'], ['top']),
						field('square-d', ['bottom-right'], ['top', 'left']),
					),
				]),
				h('section', { 'data-testid': 'three' }, [
					row(
						field('three-a', ['top-left']),
						field('three-b', ['top-right', 'bottom-right'], ['left']),
					),
					row(field('three-c', ['bottom-left', 'bottom-right'], ['top'])),
				]),
				responsive('responsive', '@lg'),
				responsive('responsive-md', '@md'),
				responsive('responsive-xl', '@xl'),
				h(
					'button',
					{
						onClick: () => {
							changed.value = !changed.value
						},
					},
					'Change borders',
				),
				field(
					'reactive',
					changed.value ? ['bottom-right'] : ['top-left'],
					changed.value ? ['left', 'top'] : [],
				),
				h('section', { class: 'flex flex-col @sm/logic:flex-row items-start' }, [
					row(
						field('responsive-sm-a', ['top-left', 'min:bottom-left']),
						field('responsive-sm-b', ['max:top-right', 'max:bottom-right'], ['left']),
					),
					row(
						field(
							'responsive-sm-c',
							['max:bottom-left', 'min:top-right', 'bottom-right'],
							['max:top', 'min:left'],
						),
					),
				]),
			])
	},
}).mount('#fixture')
