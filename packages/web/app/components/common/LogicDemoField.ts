import { defineComponent, h, type PropType } from 'vue'

type Corner = `${'min:' | 'max:' | ''}${'bottom' | 'top'}-${'left' | 'right'}`
type Join = `${'min:' | 'max:' | ''}${'left' | 'top'}`
type Breakpoint = '@sm' | '@md' | '@lg' | '@xl'

const bpMap: { min: Record<Breakpoint, string>; max: Record<Breakpoint, string> } = {
	min: { '@sm': '@sm/logic', '@md': '@md/logic', '@lg': '@lg/logic', '@xl': '@xl/logic' },
	max: {
		'@sm': '@max-sm/logic',
		'@md': '@max-md/logic',
		'@lg': '@max-lg/logic',
		'@xl': '@max-xl/logic',
	},
}
const _allClasses = [
	'rounded-tl-lg rounded-bl-lg rounded-tr-lg rounded-br-lg rounded-l-lg rounded-r-lg',
	'@sm/logic:rounded-tl-lg @sm/logic:rounded-bl-lg @sm/logic:rounded-tr-lg @sm/logic:rounded-br-lg @sm/logic:rounded-l-lg @sm/logic:rounded-r-lg',
	'@md/logic:rounded-tl-lg @md/logic:rounded-bl-lg @md/logic:rounded-tr-lg @md/logic:rounded-br-lg @md/logic:rounded-l-lg @md/logic:rounded-r-lg',
	'@lg/logic:rounded-tl-lg @lg/logic:rounded-bl-lg @lg/logic:rounded-tr-lg @lg/logic:rounded-br-lg @lg/logic:rounded-l-lg @lg/logic:rounded-r-lg',
	'@xl/logic:rounded-tl-lg @xl/logic:rounded-bl-lg @xl/logic:rounded-tr-lg @xl/logic:rounded-br-lg @xl/logic:rounded-l-lg @xl/logic:rounded-r-lg',
	'@max-sm/logic:rounded-tl-lg @max-sm/logic:rounded-bl-lg @max-sm/logic:rounded-tr-lg @max-sm/logic:rounded-br-lg @max-sm/logic:rounded-l-lg @max-sm/logic:rounded-r-lg',
	'@max-md/logic:rounded-tl-lg @max-md/logic:rounded-bl-lg @max-md/logic:rounded-tr-lg @max-md/logic:rounded-br-lg @max-md/logic:rounded-l-lg @max-md/logic:rounded-r-lg',
	'@max-lg/logic:rounded-tl-lg @max-lg/logic:rounded-bl-lg @max-lg/logic:rounded-tr-lg @max-lg/logic:rounded-br-lg @max-lg/logic:rounded-l-lg @max-lg/logic:rounded-r-lg',
	'@max-xl/logic:rounded-tl-lg @max-xl/logic:rounded-bl-lg @max-xl/logic:rounded-tr-lg @max-xl/logic:rounded-br-lg @max-xl/logic:rounded-l-lg @max-xl/logic:rounded-r-lg',
	'border border-s border-x border-b border-t border-y',
	'@sm/logic:border @sm/logic:border-s @sm/logic:border-x @sm/logic:border-b @sm/logic:border-t @sm/logic:border-y',
	'@md/logic:border @md/logic:border-s @md/logic:border-x @md/logic:border-b @md/logic:border-t @md/logic:border-y',
	'@lg/logic:border @lg/logic:border-s @lg/logic:border-x @lg/logic:border-b @lg/logic:border-t @lg/logic:border-y',
	'@xl/logic:border @xl/logic:border-s @xl/logic:border-x @xl/logic:border-b @xl/logic:border-t @xl/logic:border-y',
	'@max-sm/logic:border @max-sm/logic:border-s @max-sm/logic:border-x @max-sm/logic:border-b @max-sm/logic:border-t @max-sm/logic:border-y',
	'@max-md/logic:border @max-md/logic:border-s @max-md/logic:border-x @max-md/logic:border-b @max-md/logic:border-t @max-md/logic:border-y',
	'@max-lg/logic:border @max-lg/logic:border-s @max-lg/logic:border-x @max-lg/logic:border-b @max-lg/logic:border-t @max-lg/logic:border-y',
	'@max-xl/logic:border @max-xl/logic:border-s @max-xl/logic:border-x @max-xl/logic:border-b @max-xl/logic:border-t @max-xl/logic:border-y',
]

const replaceClasses = (classes: string[], breakpoint: Breakpoint) => {
	const min = `${bpMap.min[breakpoint]}:`,
		max = `${bpMap.max[breakpoint]}:`
	return classes.map((c) => c.replaceAll('min:', min).replaceAll('max:', max))
}

type RoundedClasses = Partial<Record<Corner, string>>
const labelRoundedClasses: RoundedClasses = {
	'top-left': 'rounded-tl-lg',
	'bottom-left': 'rounded-bl-lg',
	'min:top-left': 'min:rounded-tl-lg',
	'min:bottom-left': 'min:rounded-bl-lg',
	'max:top-left': 'max:rounded-tl-lg',
	'max:bottom-left': 'max:rounded-bl-lg',
}
const controlRoundedClasses: RoundedClasses = {
	'top-right': 'rounded-tr-lg',
	'bottom-right': 'rounded-br-lg',
	'min:top-right': 'min:rounded-tr-lg',
	'min:bottom-right': 'min:rounded-br-lg',
	'max:top-right': 'max:rounded-tr-lg',
	'max:bottom-right': 'max:rounded-br-lg',
}
type Merge = { a: string; b: string; r: string }
const classMerges: Merge[] = [
	{ a: 'rounded-tl-lg', b: 'rounded-bl-lg', r: 'rounded-l-lg' },
	{ a: 'rounded-tr-lg', b: 'rounded-br-lg', r: 'rounded-r-lg' },
	{ a: 'min:rounded-tl-lg', b: 'min:rounded-bl-lg', r: 'min:rounded-l-lg' },
	{ a: 'min:rounded-tr-lg', b: 'min:rounded-br-lg', r: 'min:rounded-r-lg' },
	{ a: 'max:rounded-tl-lg', b: 'max:rounded-bl-lg', r: 'max:rounded-l-lg' },
	{ a: 'max:rounded-tr-lg', b: 'max:rounded-br-lg', r: 'max:rounded-r-lg' },
]
function cornerClasses(
	corners: readonly Corner[],
	classes: RoundedClasses,
	breakpoint: Breakpoint,
): string[] {
	let result = corners.map((corner) => classes[corner]).filter((v) => v !== undefined)
	classMerges.forEach((merge) => {
		if (result.includes(merge.a) && result.includes(merge.b)) {
			result = result.filter((v) => v !== merge.a && v !== merge.b)
			result.push(merge.r)
		}
	})
	return replaceClasses(result, breakpoint)
}
const labelBorderClasses: string[] = [
	'border-b',
	'min:border-s border-b',
	'border-b min:border-t',
	'min:border-s border-b min:border-t',
	'max:border-s border-b',
	'border-s border-b',
	'max:border-s border-b min:border-t',
	'border-s border-b min:border-t',
	'border-b max:border-t',
	'min:border-s border-b max:border-t',
	'border-y',
	'min:border-s border-y',
	'max:border-s border-b max:border-t',
	'border-s border-b max:border-t',
	'max:border-s border-y',
	'border-s border-y',
]
const controlBorderClasses: string[] = [
	'border-x border-b',
	'border-x border-b',
	'border-x border-b min:border-t',
	'border-x border-b min:border-t',
	'border-x border-b',
	'border-x border-b',
	'border-x border-b min:border-t',
	'border-x border-b min:border-t',
	'border-x border-b max:border-t',
	'border-x border-b max:border-t',
	'border',
	'border',
	'border-x border-b max:border-t',
	'border-x border-b max:border-t',
	'border',
	'border',
]
function joinClasses(joins: readonly Join[], classes: string[], breakpoint: Breakpoint): string {
	const active = {
		minStart: 1,
		minTop: 2,
		maxStart: 4,
		maxTop: 8,
	}
	if (joins.includes('left')) {
		active.minStart = 0
		active.maxStart = 0
	}
	if (joins.includes('top')) {
		active.minTop = 0
		active.maxTop = 0
	}
	if (joins.includes('min:left')) {
		active.minStart = 0
	}
	if (joins.includes('min:top')) {
		active.minTop = 0
	}
	if (joins.includes('max:left')) {
		active.maxStart = 0
	}
	if (joins.includes('max:top')) {
		active.maxTop = 0
	}
	return (
		replaceClasses(
			[classes[active.minStart + active.minTop + active.maxStart + active.maxTop] ?? ''],
			breakpoint,
		)[0] ?? ''
	)
}
function prefixClass(cls: string): string {
	return cls.length ? ` ${cls}` : ''
}

export default defineComponent({
	props: {
		label: { type: String, required: true },
		for: { type: String, default: undefined },
		labelClass: { type: String, default: '' },
		controlClass: { type: String, default: '' },
		corners: { type: Array as PropType<readonly Corner[]>, default: undefined },
		join: { type: Array as PropType<readonly Join[]>, default: undefined },
		breakpoint: { type: String as PropType<Breakpoint>, default: '@sm' as Breakpoint },
	},
	render() {
		// An ellipsis needs a box of its own: it does not apply to the text of a flex container.
		const truncation = this.labelClass.match(/(?<!\S)(?:\S+:)?truncate(?!\S)/g)
		return h(
			'div',
			{
				'data-logic-demo-field': '',
				class: ['inline-flex max-w-full shrink-0 items-stretch'],
			},
			[
				h(
					this.for ? 'label' : 'span',
					{
						for: this.for,
						class: [
							'flex shrink-0 items-center whitespace-nowrap border-gray bg-primary/20 px-3 py-2',
							cornerClasses(this.corners ?? [], labelRoundedClasses, this.breakpoint),
							joinClasses(this.join ?? [], labelBorderClasses, this.breakpoint),
							this.labelClass,
						],
					},
					truncation
						? h('span', { class: ['min-w-0', ...truncation] }, this.label)
						: this.label,
				),
				this.$slots.default?.({
					controlClass: [
						`min-w-0 overflow-x-auto px-3 py-2 focus:relative focus:z-10 border-gray${this.for ? ' bg-black' : ' bg-primary/10'}${prefixClass(this.controlClass)}`,
						cornerClasses(this.corners ?? [], controlRoundedClasses, this.breakpoint),
						joinClasses(this.join ?? [], controlBorderClasses, this.breakpoint),
					],
				}),
			],
		)
	},
})
