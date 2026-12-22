import type { TBooking } from '@/domain/booking'
import { DEFAULT_SETTINGS, isSettings, type TSettings } from '@/domain/settings'
import { addDays, isDate, isTime } from '@/domain/time'


// TYPES
/** One-time failure for checking the UI by hand */
export type TFailure = 'conflict' | 'save-error' | 'load-error'

export interface TDatabase {
	bookings: TBooking[]
	settings: TSettings
	nextFailure: TFailure | null
}


// CONST
export const STORAGE_KEY = 'meeting-room-booking'
export const FAILURES: TFailure[] = ['conflict', 'save-error', 'load-error']


const isBooking = (value: unknown): value is TBooking => {
	if (typeof value !== 'object' || value === null) return false

	const { id, date, start, end, title } = value as Record<string, unknown>

	return typeof id === 'string'
		&& isDate(date)
		&& isTime(start)
		&& isTime(end)
		&& (title === undefined || typeof title === 'string')
}

const isDatabase = (value: unknown): value is TDatabase => {
	if (typeof value !== 'object' || value === null) return false

	const { bookings, settings, nextFailure } = value as Record<string, unknown>

	return Array.isArray(bookings)
		&& bookings.every(isBooking)
		&& isSettings(settings)
		&& (nextFailure === null || FAILURES.some(failure => failure === nextFailure))
}

export const createDemoData = (today: string): TDatabase => {
	const tomorrow = addDays(today, 1)

	return {
		bookings: [
			{ id: 'demo-1', date: today, start: '09:00', end: '09:30', title: 'Планёрка' },
			{ id: 'demo-2', date: today, start: '11:00', end: '12:30', title: 'Демо для заказчика' },
			{ id: 'demo-3', date: today, start: '16:00', end: '17:00', title: 'Собеседование' },
			{ id: 'demo-4', date: tomorrow, start: '10:00', end: '11:00', title: 'Встреча с дизайнерами' },
			{ id: 'demo-5', date: tomorrow, start: '14:00', end: '16:00' }
		],
		settings: { ...DEFAULT_SETTINGS },
		nextFailure: null
	}
}

export const saveDatabase = (database: TDatabase): void => {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(database))
}

/** Reads on every request, so several tabs work with the same data. Missing or broken data is replaced */
export const loadDatabase = (getInitial: () => TDatabase): TDatabase => {
	try {
		const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
		if (isDatabase(stored)) return stored
	} catch {
		// Not JSON: fall through to the initial data
	}

	const initial = getInitial()
	saveDatabase(initial)

	return initial
}