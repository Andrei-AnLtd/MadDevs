import { useI18n } from 'vue-i18n'
import type { ApiError } from '@/api/httpClient'
import { useSettings } from '@/composables/useSettings'
import { getLocalRange } from '@/domain/officeTime'
import type { TTimeZone } from '@/domain/settings'


// CONST
const USER_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone


/** Texts built from data and used by several components */
export const useFormat = () => {
	// USE
	const { t, locale } = useI18n({ useScope: 'global' })
	const { settings } = useSettings()


	// METHODS
	/** The date is already an office date, so it is formatted in UTC to stay as it is */
	const formatDate = (date: string, options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) =>
		new Date(`${date}T00:00:00Z`).toLocaleDateString(locale.value, { ...options, timeZone: 'UTC' })

	/** «у вас 13:00–14:00», or an empty string when the office and the user have the same time */
	const formatLocalRange = (range: { date: string, start: string, end: string }): string => {
		const local = getLocalRange(range, settings.value.timeZone, USER_ZONE)
		if (!local) return ''

		const day = local.date === range.date ? '' : `${formatDate(local.date, { day: 'numeric', month: 'short' })}, `
		const time = local.start === local.end ? local.start : `${local.start}–${local.end}`

		return t('LocalTime', { time: day + time })
	}

	const formatTimeZone = (timeZone: TTimeZone): string => t(`TimeZones.${timeZone.split('/')[1]}`)

	const formatError = (code: ApiError['code']): string => t(`Errors.${code}`)


	return { formatDate, formatLocalRange, formatTimeZone, formatError }
}