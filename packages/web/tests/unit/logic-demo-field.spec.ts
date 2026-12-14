// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import LogicDemoField from '../../app/components/common/LogicDemoField'

describe('logic demo field label truncation', () => {
	it.each([
		['truncate', ['truncate']],
		['w-16 truncate', ['truncate']],
		['max-sm:w-16 max-sm:truncate', ['max-sm:truncate']],
		['sm:max-lg:truncate px-1', ['sm:max-lg:truncate']],
	])('gives the text of "%s" its own truncated box', (labelClass, expected) => {
		const field = mount(LogicDemoField, { props: { label: 'Increment', labelClass } })
		const text = field.get('span > span')

		expect(text.text()).toBe('Increment')
		expect(text.classes()).toEqual(['min-w-0', ...expected])
		field.unmount()
	})

	it.each(['', 'w-16', 'truncated', 'text-truncate', 'truncate-none'])(
		'leaves the label "%s" unwrapped',
		(labelClass) => {
			const field = mount(LogicDemoField, { props: { label: 'Increment', labelClass } })

			expect(field.find('span > span').exists()).toBe(false)
			field.unmount()
		},
	)
})
