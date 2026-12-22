import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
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

/** What can be checked on any screen: axe rules, no sideways scrolling, targets that are easy to hit with a finger */
export const expectAccessible = async (page: Page) => {
	const { violations } = await new AxeBuilder({ page }).analyze()
	expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.html).join(', ')}`)).toEqual([])

	const { overflow, smallTargets } = await page.evaluate(() => {
		const controls = [...document.querySelectorAll('button, select, input:not([type=checkbox]), label:has([type=checkbox])')]

		return {
			overflow: [document.documentElement, ...document.querySelectorAll('dialog')]
				.map(element => element.scrollWidth - element.clientWidth),
			smallTargets: controls
				.filter(control => control.getBoundingClientRect().height < 44)
				.map(control => control.outerHTML)
		}
	})
	// Negative when the space for a scrollbar is reserved
	expect(Math.max(...overflow)).toBeLessThanOrEqual(0)
	expect(smallTargets).toEqual([])
}