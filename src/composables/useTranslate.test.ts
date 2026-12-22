import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createI18n } from 'vue-i18n'
import { describe, expect, it } from 'vitest'
import { useTranslate } from '@/composables/useTranslate'


const render = (messages?: { ru: Record<string, string> }) => {
	const i18n = createI18n({
		legacy: false,
		locale: 'ru',
		messages: { ru: { Save: 'Общее', Close: 'Закрыть' } }
	})
	const component = defineComponent({
		setup() {
			const { t } = useTranslate(messages)
			return () => h('p', `${t('Save')}|${t('Close')}`)
		}
	})

	return mount(component, { global: { plugins: [i18n] } }).text()
}


describe('useTranslate', () => {
	it('prefers component phrases and falls back to the shared locale', () => {
		expect(render({ ru: { Save: 'Своё' } })).toBe('Своё|Закрыть')
	})

	it('uses the shared locale when a component has no phrases', () => {
		expect(render()).toBe('Общее|Закрыть')
	})
})