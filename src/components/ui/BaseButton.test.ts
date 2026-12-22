import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import BaseButton from './BaseButton.vue'


describe('BaseButton', () => {
	it.each([{ disabled: true }, { loading: true }])('ignores clicks but keeps the focus with %o', async props => {
		const onClick = vi.fn()
		const onSubmit = vi.fn((event: Event) => event.preventDefault())
		const form = document.body.appendChild(document.createElement('form'))
		form.addEventListener('submit', onSubmit)
		const wrapper = mount(BaseButton, { props: { type: 'submit' }, attrs: { onClick }, attachTo: form })

		await wrapper.trigger('click')
		expect([onClick, onSubmit].map(({ mock }) => mock.calls.length)).toEqual([1, 1])

		wrapper.element.focus()
		await wrapper.setProps(props)
		await wrapper.trigger('click')
		expect([onClick, onSubmit].map(({ mock }) => mock.calls.length)).toEqual([1, 1])
		expect(document.activeElement).toBe(wrapper.element)
		wrapper.unmount()
	})
})