import { useI18n } from 'vue-i18n'
import type { ApiError } from '@/api/httpClient'
import { useSettings } from '@/composables/useSettings'
import type { TBooking } from '@/domain/booking'
import { getLocalTime } from '@/domain/officeTime'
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

	/** «У вас: 14:00–15:30», or an empty string when the user's clock shows the same as the office */
	const formatLocalTime = ({ date, start, end }: Pick<TBooking, 'date' | 'start' | 'end'>): string => {
		const getLocal = (time: string) => getLocalTime(date, time, settings.value.timeZone, USER_ZONE)
		const from = getLocal(start)
		if (from.date === date && from.time === start) return ''

		const day = from.date === date ? '' : `${formatDate(from.date, { day: 'numeric', month: 'short' })}, `
		const time = start === end ? from.time : `${from.time}–${getLocal(end).time}`

		return t('LocalTime', { time: day + time })
	}

	const formatTimeZone = (timeZone: TTimeZone): string => t(`TimeZones.${timeZone.split('/')[1]}`)

	const formatError = (code: ApiError['code']): string => t(`Errors.${code}`)


	return { formatDate, formatLocalTime, formatTimeZone, formatError }
}