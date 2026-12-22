import { http, HttpResponse } from 'msw/http'
import { effectScope, type EffectScope } from 'vue'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TBooking, TBookingInput } from '@/domain/booking'
import { DEFAULT_SETTINGS } from '@/domain/settings'
import { server } from '@/mocks/node'
import { STORAGE_KEY, type TDatabase, type TFailure } from '@/mocks/storage'
import { useBookingForm } from './useBookingForm'


// CONST
// Far enough to stay in the future
const DATE = '2090-01-02'
const input: TBookingInput = { date: DATE, start: '10:00', end: '11:00', title: 'Sync' }

let scope: EffectScope

const setDatabase = (bookings: TBooking[] = [], nextFailure: TFailure | null = null) =>
	localStorage.setItem(STORAGE_KEY, JSON.stringify({ bookings, settings: DEFAULT_SETTINGS, nextFailure }))
const getBookings = () => (JSON.parse(localStorage.getItem(STORAGE_KEY)!) as TDatabase).bookings

const setup = (initial = input) => scope.run(() => useBookingForm(initial))!


beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
	scope = effectScope()
	setDatabase()
})
afterEach(() => {
	scope.stop()
	server.resetHandlers()
})
afterAll(() => server.close())


describe('submit', () => {
	it('returns the created booking', async () => {
		const form = setup()

		expect(await form.submit()).toMatchObject(input)
		expect(getBookings()).toHaveLength(1)
	})

	it('sends nothing while a rule is broken', async () => {
		const form = setup()
		form.fields.end = '10:15'

		expect(form.errors.value).toEqual({ end: 'TOO_SHORT' })
		expect(await form.submit()).toBeNull()
		expect(getBookings()).toEqual([])
	})

	it('ignores the second click', async () => {
		const form = setup()
		const results = await Promise.all([form.submit(), form.submit()])

		expect(results.filter(Boolean)).toHaveLength(1)
		expect(getBookings()).toHaveLength(1)
	})

	it('keeps the values after 409, shows the taken time and accepts another one', async () => {
		setDatabase([], 'conflict')
		const form = setup()

		expect(await form.submit()).toBeNull()
		expect(form.serverError.value?.code).toBe('CONFLICT')
		expect(form.fields).toEqual(input)

		// The list was requested again, so the form itself knows about the new booking
		await vi.waitFor(() => expect(form.errors.value).toEqual({ start: 'CONFLICT' }))
		expect(form.startOptions.value.find(option => option.time === '10:00')?.reason).toBe('busy')

		form.setStart('11:00')
		expect(form.serverError.value).toBeNull()
		expect(form.fields).toMatchObject({ start: '11:00', end: '12:00', title: 'Sync' })
		expect(await form.submit()).toMatchObject({ start: '11:00' })
	})

	it.each([
		['422', () => HttpResponse.json({ code: 'IN_PAST', field: 'start' }, { status: 422 }), { code: 'IN_PAST', field: 'start' }],
		['500', () => HttpResponse.json({ code: 'SERVER_ERROR' }, { status: 500 }), { code: 'SERVER_ERROR' }],
		['a lost connection', () => HttpResponse.error(), { code: 'NETWORK' }]
	])('keeps the values after %s and can be sent again', async (_, response, expected) => {
		server.use(http.post('*/api/bookings', response, { once: true }))
		const form = setup()

		expect(await form.submit()).toBeNull()
		expect(form.serverError.value).toMatchObject(expected)
		expect(form.fields).toEqual(input)
		expect(form.loading.value).toBe(false)
		expect(await form.submit()).toMatchObject(input)
	})
})


describe('fields', () => {
	it('keeps the duration when the start moves', () => {
		const form = setup({ ...input, end: '11:30' })
		form.setStart('14:00')
		expect(form.fields.end).toBe('15:30')

		form.setStart('17:00')
		expect(form.fields.end).toBe('18:00')
	})

	it('does not change the time silently when the date changes', async () => {
		setDatabase([{ id: 'a', date: '2090-01-03', start: '10:30', end: '11:30' }])
		const form = setup()
		form.fields.date = '2090-01-03'

		await vi.waitFor(() => expect(form.errors.value).toEqual({ start: 'CONFLICT' }))
		expect(form.fields).toMatchObject({ start: '10:00', end: '11:00' })
	})

	it('survives an empty date', () => {
		const form = setup()
		form.fields.date = ''

		expect(form.errors.value).toEqual({ date: 'INVALID_FORMAT' })
		expect(form.startOptions.value.every(option => !option.reason)).toBe(true)
	})
})