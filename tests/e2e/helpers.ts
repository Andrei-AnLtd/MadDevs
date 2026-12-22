import type { Page } from '@playwright/test'
import type { TFailure } from '../../src/api/mockApi'
import type { TBooking } from '../../src/domain/booking'
import type { TDatabase } from '../../src/mocks/storage'


// CONST
/** 10:07 in Bishkek, 13:07 in Tokyo, where the test browser lives */
export const NOW = new Date('2026-12-22T04:07:00Z')
export const STORAGE_KEY = 'meeting-room-booking'
export const TODAY = '2026-12-22'
export const TOMORROW = '2026-12-23'


export const booking = (id: string, date: string, start: string, end: string, title = id): TBooking =>
	({ id, date, start, end, title })

/** Opens the app at a fixed moment. Without `bookings` the app creates its demo data */
export const openApp = async (page: Page, { bookings, now = NOW }: { bookings?: TBooking[], now?: Date } = {}) => {
	await page.clock.setFixedTime(now)

	if (bookings) {
		const database: TDatabase = {
			bookings,
			settings: { slotStep: 15, timeZone: 'Asia/Bishkek', allowDateChange: true },
			nextFailure: null
		}
		await page.addInitScript(({ key, value }) => {
			// Runs on every load, so a reload must not erase what the test has done
			if (!localStorage.getItem(key)) localStorage.setItem(key, value)
		}, { key: STORAGE_KEY, value: JSON.stringify(database) })
	}

	await page.goto('/')
}

export const getItems = (page: Page) => page.getByRole('region', { name: 'Расписание' }).getByRole('listitem')

/** Asks the mock server to fail once */
export const failNext = (page: Page, type: TFailure) => page.evaluate(async body => {
	await fetch('/api/__mock/next-failure', { method: 'POST', body })
}, JSON.stringify({ type }))