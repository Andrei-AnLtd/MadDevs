import {
	MAX_DURATION,
	MIN_DURATION,
	WORK_END,
	WORK_START,
	type TBooking,
	type TBookingStatus
} from './booking'
import { getBookingStatus, isSlotPast } from './bookingRules'
import type { TZonedTime } from './officeTime'
import { toMinutes, toTime } from './time'


// TYPES
export type TUnavailableReason = 'past' | 'busy'

export interface TTimeOption {
	time: string
	/** null when the time can be chosen */
	reason: TUnavailableReason | null
}

export interface TSlotContext {
	date: string
	bookings: TBooking[]
	step: number
	now: TZonedTime
	/** The booking being edited: it does not take time from itself */
	excludedId?: string
}

export interface TTimeRange {
	start: string
	end: string
}

export type TDayInterval = TTimeRange & (
	| { type: 'booking', booking: TBooking, status: TBookingStatus }
	/** `suggestion` is the time to prefill, null when the gap is too short to book */
	| { type: 'free', suggestion: TTimeRange | null }
	| { type: 'past' }
)


// CONST
const DEFAULT_DURATION = 60


const alignUp = (minutes: number, step: number) => WORK_START + Math.ceil((minutes - WORK_START) / step) * step

const alignDown = (minutes: number, step: number) => WORK_START + Math.floor((minutes - WORK_START) / step) * step

const getDayBookings = ({ date, bookings, excludedId }: Pick<TSlotContext, 'date' | 'bookings' | 'excludedId'>) =>
	bookings
		.filter(booking => booking.date === date && booking.id !== excludedId)
		.map(booking => ({ booking, start: toMinutes(booking.start), end: toMinutes(booking.end) }))
		.sort((a, b) => a.start - b.start)

/** Start times of the day. `current` stays in the list even when it does not match the step */
export const getStartOptions = (context: TSlotContext, current?: string): TTimeOption[] => {
	const { date, step, now } = context
	const taken = getDayBookings(context)
	const times = new Set<number>()

	for (let start = WORK_START; alignUp(start + MIN_DURATION, step) <= WORK_END; start += step) times.add(start)
	if (current) times.add(toMinutes(current))

	return [...times].sort((a, b) => a - b).map(start => {
		const end = alignUp(start + MIN_DURATION, step)
		let reason: TUnavailableReason | null = null

		if (isSlotPast(date, start, step, now)) reason = 'past'
		else if (taken.some(item => start < item.end && item.start < end)) reason = 'busy'

		return { time: toTime(start), reason }
	})
}

/** End times allowed by the duration limits. `current` stays in the list even when it breaks them */
export const getEndOptions = (context: TSlotContext, start: string, current?: string): TTimeOption[] => {
	const from = toMinutes(start)
	const taken = getDayBookings(context)
	const times = new Set<number>()

	for (
		let end = alignUp(from + MIN_DURATION, context.step);
		end <= Math.min(from + MAX_DURATION, WORK_END);
		end += context.step
	) times.add(end)
	if (current) times.add(toMinutes(current))

	return [...times].sort((a, b) => a - b).map(end => ({
		time: toTime(end),
		reason: taken.some(item => from < item.end && item.start < end) ? 'busy' : null
	}))
}

/** Keeps the wanted duration when possible, otherwise takes the closest shorter one, then any available */
export const pickEnd = (context: TSlotContext, start: string, duration = DEFAULT_DURATION): string | null => {
	const available = getEndOptions(context, start).filter(option => !option.reason).map(option => option.time)
	const wanted = toMinutes(start) + duration

	return available.findLast(time => toMinutes(time) <= wanted) ?? available[0] ?? null
}

const getSuggestion = (context: TSlotContext, from: number, to: number): TTimeRange | null => {
	const start = alignUp(from, context.step)
	if (alignUp(start + MIN_DURATION, context.step) > to) return null

	const end = pickEnd(context, toTime(start))

	return end ? { start: toTime(start), end } : null
}

/** Minute when bookable time begins on the given date */
const getOpenFrom = ({ date, step, now }: TSlotContext): number => {
	if (date < now.date) return WORK_END
	if (date > now.date) return WORK_START

	return Math.min(Math.max(alignDown(now.minutes, step), WORK_START), WORK_END)
}

/** Splits the working day into bookings, free time and past time without gaps */
export const buildDayIntervals = (context: TSlotContext): TDayInterval[] => {
	const intervals: TDayInterval[] = []
	const openFrom = getOpenFrom(context)
	let cursor = WORK_START

	const addGap = (from: number, to: number) => {
		const border = Math.min(Math.max(from, openFrom), to)

		if (border > from) intervals.push({ type: 'past', start: toTime(from), end: toTime(border) })
		if (to > border) {
			intervals.push({
				type: 'free',
				start: toTime(border),
				end: toTime(to),
				suggestion: getSuggestion(context, border, to)
			})
		}
	}

	for (const { booking, start, end } of getDayBookings(context)) {
		if (start > cursor) addGap(cursor, start)

		intervals.push({
			type: 'booking',
			start: booking.start,
			end: booking.end,
			booking,
			status: getBookingStatus(booking, context.now)
		})
		cursor = Math.max(cursor, end)
	}

	if (cursor < WORK_END) addGap(cursor, WORK_END)

	return intervals
}

/** True when the booking would start at once and could not be changed afterwards */
export const isCurrentSlot = (date: string, start: string, now: TZonedTime): boolean =>
	date === now.date && toMinutes(start) <= now.minutes