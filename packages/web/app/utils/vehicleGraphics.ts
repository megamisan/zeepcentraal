import { type FunctionalComponent, h } from 'vue'

interface VehicleMainProps {
	defaultColor: string
	focusColor: string
	focused: boolean
	grabbed: boolean
	grabColor: string
	hoverColor: string
	hovered: boolean
}

interface VehicleTopProps extends VehicleMainProps {
	centerColor?: string
	directionColor: string
}

const mainPropsRequirements = {
	grabbed: { type: Boolean, required: true },
	hovered: { type: Boolean, required: true },
	focused: { type: Boolean, required: true },
	defaultColor: { type: String, required: true },
	grabColor: { type: String, required: true },
	hoverColor: { type: String, required: true },
	focusColor: { type: String, required: true },
}
const topPropsRequirements = {
	...mainPropsRequirements,
	directionColor: { type: String, required: true },
	centerColor: { type: String, default: undefined },
}

export function useDynamicColors(props: VehicleMainProps): { fill: string; stroke: string } {
	const colors = {
		def: props.defaultColor,
		grab: props.grabColor,
		hov: props.hoverColor,
		foc: props.focusColor,
	}
	const state = {
		grab: props.grabbed,
		hov: props.hovered,
		foc: props.focused,
	}
	const fill = state.grab ? colors.grab : colors.def
	let stroke = 'none'
	if (!state.grab) {
		if (state.foc) {
			stroke = colors.foc
		} else if (state.hov) {
			stroke = colors.hov
		}
	}
	return { fill, stroke }
}

export const VehicleTop: FunctionalComponent<VehicleTopProps> = (props) => {
	const { fill, stroke } = useDynamicColors(props)
	const elements = [
		h('path', {
			d: 'M-4 6v-12a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2zM-1-.707v4a1 1 0 0 0 2 0v-4l.5.5a1 1 0 0 0 1.414-1.414l-2.914-2.914l-2.914 2.914a1 1 0 0 0 1.414 1.414zM-8 9v-4a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1zM-8-5v-4a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1zM5 9v-4a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1zM5-5v-4a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1z',
			fill,
			stroke,
			'stroke-width': '1',
		}),
		h('path', {
			d: 'M-1-.707v4a1 1 0 0 0 2 0v-4l.5.5a1 1 0 0 0 1.414-1.414l-2.914-2.914l-2.914 2.914a1 1 0 0 0 1.414 1.414z',
			fill: props.directionColor,
		}),
	]
	if (props.centerColor) {
		elements.push(h('circle', { cx: '0', cy: '0', r: '1', fill: props.centerColor }))
	}
	return elements
}
VehicleTop.props = topPropsRequirements
VehicleTop.inheritAttrs = false
VehicleTop.displayName = 'VehicleTop'

export const VehicleRotationHandle: FunctionalComponent<VehicleMainProps> = (props) => {
	const { fill, stroke } = useDynamicColors(props)
	// From "M10.607-18.371A21.213 21.213 0 0 1 18.371-10.607M14.607-19.121l-4 .75l0 3.5M19.121-14.607l-.75 4l-3.5 0" with stroke=2
	return h('path', {
		d: 'M14.552-20.119A1 1 0 0 0 14.422-20.104L10.422-19.353A1 1 0 0 0 9.607-18.371L9.607-14.871A1 1 0 0 0 11.608 -14.871L11.608-16.549C13.529-15.202 15.202-13.529 16.549-11.608L14.871-11.608A1 1 0 0 0 14.871-9.607L18.371-9.607A1 1 0 0 0 19.353-10.422L20.104-14.422A1 1 0 0 0 18.138-14.791L17.845-13.228C16.542-14.986 14.986-16.542 13.228-17.845L14.791-18.138A1 1 0 0 0 14.552-20.119z',
		fill,
		stroke,
		'stroke-width': '1',
	})
}
VehicleRotationHandle.props = mainPropsRequirements
VehicleRotationHandle.inheritAttrs = false
VehicleRotationHandle.displayName = 'VehicleRotationHandle'

type VehicleOtherProps = { color: string; transform?: string }
const vehicleOtherRequirements = {
	color: { type: String, required: true },
	transform: { type: String, required: false },
}

export const VehicleFront: FunctionalComponent<VehicleOtherProps> = (props) => {
	const additional: Record<string, unknown> = {}
	if (props.transform) {
		additional.transform = props.transform
	}
	return h('path', {
		d: 'M-8 0l6-10h4l6 10v4h-16zM-16 2a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2zM10 2a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2zM-10 3.5l2-3v3l-2 3zM8 .5l2 3v3l-2-3z',
		fill: props.color,
		...additional,
	})
}
VehicleFront.props = vehicleOtherRequirements
VehicleFront.inheritAttrs = false
VehicleFront.displayName = 'VehicleFront'

export const VehicleSide: FunctionalComponent<VehicleOtherProps> = (props) => {
	const additional: Record<string, unknown> = {}
	if (props.transform) {
		additional.transform = props.transform
	}
	return h('path', {
		d: 'M-16 4v-4l2-10l30 10v4M-14 0a6 6 0 0 1 0 12a6 6 0 0 1 0-12M14 0a6 6 0 0 1 0 12a6 6 0 0 1 0-12',
		fill: props.color,
		...additional,
	})
}
VehicleSide.props = vehicleOtherRequirements
VehicleSide.inheritAttrs = false
VehicleSide.displayName = 'VehicleSide'

type VehicleSystemProps = {
	hColor: string
	vColor: string
}
const vehicleSystemRequirements = {
	hColor: { type: String, required: true },
	vColor: { type: String, required: true },
}

export const VehicleSystem: FunctionalComponent<VehicleSystemProps> = (props) => {
	return h(
		'g',
		{
			'stroke-width': '1',
			'stroke-linecap': 'round',
			'stroke-linejoin': 'round',
			fill: 'none',
		},
		[
			h('path', { d: 'M0 0h20l-5 5m0-10l5 5', stroke: props.hColor }),
			h('path', { d: 'M0 0v-20l-5 5m10 0l-5 -5', stroke: props.vColor }),
		],
	)
}
VehicleSystem.props = vehicleSystemRequirements
VehicleSystem.inheritAttrs = false
VehicleSystem.displayName = 'VehicleSystem'
