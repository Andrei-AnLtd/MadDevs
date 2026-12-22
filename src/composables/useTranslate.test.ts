import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createI18n } from 'vue-i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useTranslate } from '@/composables/useTranslate'


const render = (messages?: { ru: Record<string, string> }, keys = ['Save', 'Close']) => {
	const i18n = createI18n({
		legacy: false,
		locale: 'ru',
		messages: { ru: { Save: 'Общее', Close: 'Закрыть' } }
	})
	const component = defineComponent({
		setup() {
			const { t } = useTranslate(messages)
			return () => h('p', keys.map(key => t(key)).join('|'))
		}
	})

	return mount(component, { global: { plugins: [i18n] } }).text()
}


describe('useTranslate', () => {
	const warn = vi.spyOn(console, 'warn')

	beforeEach(() => warn.mockReset())

	it('prefers component phrases and falls back to the shared locale', () => {
		expect(render({ ru: { Save: 'Своё' } })).toBe('Своё|Закрыть')
		expect(warn).not.toHaveBeenCalled()
	})

	it('uses the shared locale when a component has no phrases', () => {
		expect(render()).toBe('Общее|Закрыть')
	})

	it('warns about a phrase that does not exist anywhere', () => {
		expect(render(undefined, ['Typo'])).toBe('Typo')
		expect(warn).toHaveBeenCalled()
	})
})