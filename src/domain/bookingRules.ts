import {
	MAX_DURATION,
	MIN_DURATION,
	WORK_END,
	WORK_START,
	type TBooking,
	type TBookingField,
	type TBookingInput,
	type TBookingStatus,
	type TRuleCode,
	type TViolation
} from './booking'
import type { TZonedTime } from './officeTime'
import type { TSettings } from './settings'
import { isDate, isTime, toMinutes } from './time'


// TYPES
type TRange = Pick<TBooking, 'date' | 'start' | 'end'>

export interface TValidationContext {
	/** Bookings to check for overlaps; other dates are ignored */
	bookings: TBooking[]
	settings: TSettings
	/** Current office time */
	now: TZonedTime
	/** The booking being edited */
	original?: TBooking
}


/** Ranges that only touch each other do not overlap */
export const hasOverlap = (a: TRange, b: TRange): boolean =>
	a.date === b.date
	&& toMinutes(a.start) < toMinutes(b.end)
	&& toMinutes(b.start) < toMinutes(a.end)

/** A slot is past once it has ended, so the current one can still be booked */
export const isSlotPast = (date: string, start: number, step: number, now: TZonedTime): boolean => {
	if (date !== now.date) return date < now.date

	return start + step <= now.minutes
}

export const isAligned = (minutes: number, step: number): boolean => (minutes - WORK_START) % step === 0

export const getBookingStatus = (booking: TRange, now: TZonedTime): TBookingStatus => {
	if (booking.date !== now.date) return booking.date > now.date ? 'upcoming' : 'finished'
	if (now.minutes < toMinutes(booking.start)) return 'upcoming'

	return now.minutes < toMinutes(booking.end) ? 'active' : 'finished'
}

/** Checks every business rule. Used both by the form and by the mock server */
export const validateBooking = (input: TBookingInput, context: TValidationContext): TViolation[] => {
	const { bookings, settings, now, original } = context
	const violations: TViolation[] = []
	const add = (code: TRuleCode, field: TBookingField) => violations.push({ code, field })

	if (!isDate(input.date)) add('INVALID_FORMAT', 'date')
	if (!isTime(input.start)) add('INVALID_FORMAT', 'start')
	if (!isTime(input.end)) add('INVALID_FORMAT', 'end')
	// The other rules make no sense for unreadable values
	if (violations.length) return violations

	const start = toMinutes(input.start)
	const end = toMinutes(input.end)

	if (original && original.date !== input.date && !settings.allowDateChange) add('DATE_CHANGE_DISABLED', 'date')

	if (input.date < now.date) add('IN_PAST', 'date')
	else if (isSlotPast(input.date, start, settings.slotStep, now)) add('IN_PAST', 'start')

	if (start < WORK_START || start >= WORK_END) add('OUT_OF_WORKDAY', 'start')
	if (end <= WORK_START || end > WORK_END) add('OUT_OF_WORKDAY', 'end')

	// A booking made with another step keeps its time until that time is edited
	const isTimeKept = original?.start === input.start && original.end === input.end
	if (!isTimeKept) {
		if (!isAligned(start, settings.slotStep)) add('NOT_ALIGNED', 'start')
		if (!isAligned(end, settings.slotStep)) add('NOT_ALIGNED', 'end')
	}

	if (start >= end) {
		add('END_BEFORE_START', 'end')
		return violations
	}

	if (end - start < MIN_DURATION) add('TOO_SHORT', 'end')
	if (end - start > MAX_DURATION) add('TOO_LONG', 'end')

	const isTaken = bookings.some(booking => booking.id !== original?.id && hasOverlap(booking, input))
	if (isTaken) add('CONFLICT', 'start')

	return violations
}