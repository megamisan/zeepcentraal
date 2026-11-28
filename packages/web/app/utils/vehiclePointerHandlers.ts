import { type Ref, toRef } from 'vue'

import type { VehiclePosition } from '~/utils/graphic2d'
import {
	type AnimatedPointerHandlerOptions,
	AnimatedRotatePointerCaptureHandler,
	AnimatedTranslatePointerCaptureHandler,
} from '~/utils/svgPointerCapture'

type HandleRefs<T> = Pick<AnimatedPointerHandlerOptions<T>, 'grabRef' | 'hoverRef' | 'focusRef'>

export class VehicleMoveHandler<T> extends AnimatedTranslatePointerCaptureHandler<T> {
	constructor(
		handle: Element,
		zero: Element,
		position: VehiclePosition,
		value: T,
		refs: HandleRefs<T>,
		label: string,
	) {
		super(handle, zero, {
			keyboard: { label: `${label} position; use arrow keys to move`, step: 5 },
			value,
			...refs,
			xRef: toRef(position, 'dx'),
			yRef: toRef(position, 'dz'),
		})
	}
}

export class VehicleYawHandler<T> extends AnimatedRotatePointerCaptureHandler<T> {
	constructor(
		handle: Element,
		zero: Element,
		angle: Ref<number>,
		value: T,
		refs: HandleRefs<T>,
		label: string,
	) {
		super(handle, zero, {
			keyboard: {
				label: `${label} rotation; use arrow keys to rotate; maintain ALT to use small steps`,
				step: 5,
				smallStep: 1,
				slider: { min: 0, max: 360, value: angle },
			},
			value,
			...refs,
			aRef: angle,
			aOffset: 45,
		})
	}
}
