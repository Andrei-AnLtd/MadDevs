import { useI18n } from 'vue-i18n'
import type { ApiError } from '@/api/httpClient'
import { useSettings } from '@/composables/useSettings'
import type { TBooking } from '@/domain/booking'
import { getLocalTime } from '@/domain/officeTime'
import type { TTimeZone } from '@/domain/settings'


// TYPES
type TRange = Pick<TBooking, 'date' | 'start' | 'end'>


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

	const getLocal = (date: string, time: string) => getLocalTime(date, time, settings.value.timeZone, USER_ZONE)

	const formatDay = (date: string) => formatDate(date, { day: 'numeric', month: 'short' })

	/** Office time on the user's clock: «14:00», or «01:00, 23 дек.» when it is another day there */
	const formatTime = (date: string, time: string): string => {
		const local = getLocal(date, time)

		return local.date === date ? local.time : `${local.time}, ${formatDay(local.date)}`
	}

	/** Office range on the user's clock. `day` is empty unless the user has another date */
	const formatRange = ({ date, start, end }: TRange) => {
		const local = getLocal(date, start)

		return {
			date: local.date,
			day: local.date === date ? '' : formatDay(local.date),
			time: `${local.time}–${getLocal(date, end).time}`
		}
	}

	/** «В офисе (Бишкек): 11:00–12:30», or an empty string when the user's clock shows the same */
	const formatOfficeTime = ({ date, start, end }: TRange): string => {
		const local = getLocal(date, start)
		if (local.date === date && local.time === start) return ''

		const day = local.date === date ? '' : `${formatDay(date)}, `
		const time = start === end ? start : `${start}–${end}`

		return t('OfficeTime', { zone: formatTimeZone(settings.value.timeZone), time: day + time })
	}

	const formatTimeZone = (timeZone: TTimeZone): string => t(`TimeZones.${timeZone.split('/')[1]}`)

	const formatError = (code: ApiError['code']): string => t(`Errors.${code}`)


	return { formatDate, formatTime, formatRange, formatOfficeTime, formatTimeZone, formatError }
}