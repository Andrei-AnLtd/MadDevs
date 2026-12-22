import type { TFailure } from '@/api/mockApi'
import { MAX_TITLE_LENGTH, type TBooking, type TBookingField, type TBookingInput } from '@/domain/booking'
import { getBookingStatus, hasOverlap, validateBooking } from '@/domain/bookingRules'
import type { TServerErrorCode } from '@/domain/errors'
import { getZonedTime } from '@/domain/officeTime'
import { DEFAULT_SETTINGS, isSettings, type TSettings } from '@/domain/settings'
import { isDate } from '@/domain/time'
import { createDemoData, FAILURES, loadDatabase, saveDatabase, type TDatabase } from './storage'


export class ServiceError extends Error {
	constructor(
		readonly status: number,
		readonly code: TServerErrorCode,
		readonly field?: TBookingField
	) {
		super(code)
	}
}


const load = () => loadDatabase(() => createDemoData(getZonedTime(new Date(), DEFAULT_SETTINGS.timeZone).date))

const getNow = (database: TDatabase) => getZonedTime(new Date(), database.settings.timeZone)

/** Returns true once after the failure was requested */
const takeFailure = (database: TDatabase, failure: TFailure): boolean => {
	if (database.nextFailure !== failure) return false

	database.nextFailure = null
	saveDatabase(database)

	return true
}

const toRecord = (body: unknown): Record<string, unknown> =>
	typeof body === 'object' && body !== null ? body as Record<string, unknown> : {}

/** Takes known fields only. Wrong types survive until validation, which reports them */
const toInput = (body: unknown, original?: TBooking): TBookingInput => {
	const { date, start, end, title } = { ...original, ...toRecord(body) }
	const cleanTitle = typeof title === 'string' ? title.trim().slice(0, MAX_TITLE_LENGTH) : ''

	return {
		date: date as string,
		start: start as string,
		end: end as string,
		...(cleanTitle && { title: cleanTitle })
	}
}

const assertValid = (input: TBookingInput, database: TDatabase, original?: TBooking): void => {
	const violations = validateBooking(input, {
		bookings: database.bookings,
		settings: database.settings,
		now: getNow(database),
		original
	})
	// 409 means only an overlap, so any broken rule is reported first
	const violation = violations.find(({ code }) => code !== 'CONFLICT') ?? violations[0]

	if (violation) throw new ServiceError(violation.code === 'CONFLICT' ? 409 : 422, violation.code, violation.field)
}

/**
 * Acts as if somebody took the time a moment earlier, so the refreshed list shows a real conflict.
 * Nobody can take the time the edited booking already holds, so such a request is let through.
 */
const simulateConflict = (input: TBookingInput, database: TDatabase, original?: TBooking): void => {
	if (original && hasOverlap(original, input)) return
	if (!takeFailure(database, 'conflict')) return

	const { date, start, end } = input
	database.bookings.push({ id: crypto.randomUUID(), date, start, end, title: 'Чужая бронь' })
	saveDatabase(database)

	throw new ServiceError(409, 'CONFLICT', 'start')
}

const findEditable = (id: string, database: TDatabase): TBooking => {
	const booking = database.bookings.find(item => item.id === id)

	if (!booking) throw new ServiceError(404, 'NOT_FOUND')
	if (getBookingStatus(booking, getNow(database)) !== 'upcoming') throw new ServiceError(422, 'BOOKING_LOCKED')

	return booking
}


export const getBookings = (date: string | null): TBooking[] => {
	const database = load()

	if (takeFailure(database, 'load-error')) throw new ServiceError(500, 'SERVER_ERROR')
	if (!isDate(date)) throw new ServiceError(422, 'INVALID_FORMAT', 'date')

	return database.bookings
		.filter(booking => booking.date === date)
		.sort((a, b) => a.start.localeCompare(b.start))
}

export const createBooking = (body: unknown): TBooking => {
	const database = load()
	if (takeFailure(database, 'save-error')) throw new ServiceError(500, 'SERVER_ERROR')

	const input = toInput(body)
	assertValid(input, database)
	simulateConflict(input, database)

	const booking: TBooking = { id: crypto.randomUUID(), ...input }
	database.bookings.push(booking)
	saveDatabase(database)

	return booking
}

export const updateBooking = (id: string, body: unknown): TBooking => {
	const database = load()
	if (takeFailure(database, 'save-error')) throw new ServiceError(500, 'SERVER_ERROR')

	const original = findEditable(id, database)
	const input = toInput(body, original)
	assertValid(input, database, original)
	simulateConflict(input, database, original)

	const booking: TBooking = { id, ...input }
	database.bookings = database.bookings.map(item => item.id === id ? booking : item)
	saveDatabase(database)

	return booking
}

export const deleteBooking = (id: string): void => {
	const database = load()
	if (takeFailure(database, 'save-error')) throw new ServiceError(500, 'SERVER_ERROR')

	const { id: foundId } = findEditable(id, database)
	database.bookings = database.bookings.filter(item => item.id !== foundId)
	saveDatabase(database)
}

export const getSettings = (): TSettings => load().settings

export const updateSettings = (body: unknown): TSettings => {
	const database = load()
	const { slotStep, timeZone, allowDateChange } = { ...database.settings, ...toRecord(body) }
	const settings = { slotStep, timeZone, allowDateChange }

	if (!isSettings(settings)) throw new ServiceError(422, 'INVALID_SETTINGS')

	database.settings = settings
	saveDatabase(database)

	return settings
}

export const setNextFailure = (body: unknown): void => {
	const database = load()
	const { type } = toRecord(body)

	database.nextFailure = FAILURES.find(failure => failure === type) ?? null
	saveDatabase(database)
}