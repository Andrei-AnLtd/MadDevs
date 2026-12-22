import { useI18n } from 'vue-i18n'


// TYPES
type TMessages = Record<'ru', Record<string, string>>


/**
 * Component phrases come first, everything else is taken from locales/ru.json.
 * vue-i18n can fall back by itself, but it warns about every shared phrase, and real mistakes get lost among them.
 */
export const useTranslate = (messages: TMessages = { ru: {} }) => {
	const local = useI18n({ useScope: 'local', messages })
	const shared = useI18n({ useScope: 'global' })


	return {
		t: (key: string, params: Record<string, unknown> = {}): string =>
			Object.hasOwn(messages.ru, key) ? local.t(key, params) : shared.t(key, params)
	}
}