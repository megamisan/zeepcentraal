// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'

import RandomDemo from '../../app/components/content/Logic/RandomDemo.vue'
import { mountLogicComponent, readSignal, setSignal } from '../support/logic-component'

afterEach(() => vi.restoreAllMocks())

it('generates only on a 0 to 1 edge, even when successive results are equal', async () => {
	const random = vi.spyOn(Math, 'random').mockReturnValue(0.5)
	const demo = mountLogicComponent(RandomDemo)
	await setSignal(demo, 'Max', 10)
	expect(random).not.toHaveBeenCalled()
	await setSignal(demo, 'Trigger', 1)
	expect(random).toHaveBeenCalledTimes(1)
	expect(readSignal(demo, 'Result')).toBe('5')
	await setSignal(demo, 'Trigger', 2)
	await setSignal(demo, 'Trigger', 1)
	expect(random).toHaveBeenCalledTimes(1)
	await setSignal(demo, 'Trigger', 0)
	await setSignal(demo, 'Trigger', 1)
	expect(random).toHaveBeenCalledTimes(2)
	expect(readSignal(demo, 'Result')).toBe('5')
	demo.unmount()
})
