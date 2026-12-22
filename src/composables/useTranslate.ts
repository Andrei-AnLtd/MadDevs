import { useI18n } from 'vue-i18n'


// TYPES
type TMessages = Record<'ru', Record<string, string>>


// Component phrases come first, everything else falls back to locales/ru.json.
// The local warnings are off because such a fallback is expected; a key missing from both still warns.
export const useTranslate = (messages: TMessages = { ru: {} }) => useI18n({
	useScope: 'local',
	messages,
	missingWarn: false,
	fallbackWarn: false
})