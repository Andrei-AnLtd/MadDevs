import { http, HttpResponse } from 'msw/http'
import { effectScope, type EffectScope } from 'vue'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TFailure } from '@/api/mockApi'
import type { TBooking, TBookingInput } from '@/domain/booking'
import { DEFAULT_SETTINGS } from '@/domain/settings'
import { server } from '@/mocks/node'
import { STORAGE_KEY, type TDatabase } from '@/mocks/storage'
import { useBookingForm } from './useBookingForm'
import { useSettings } from './useSettings'


// CONST
// Far enough to stay in the future
const DATE = '2090-01-02'
const input: TBookingInput = { date: DATE, start: '10:00', end: '11:00', title: 'Sync' }

let scope: EffectScope

const setDatabase = (bookings: TBooking[] = [], nextFailure: TFailure | null = null) =>
	localStorage.setItem(STORAGE_KEY, JSON.stringify({ bookings, settings: DEFAULT_SETTINGS, nextFailure }))
const getBookings = () => (JSON.parse(localStorage.getItem(STORAGE_KEY)!) as TDatabase).bookings

const setup = (initial = input, original?: TBooking) => scope.run(() => useBookingForm(initial, original))!


beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
	scope = effectScope()
	setDatabase()
})
afterEach(() => {
	scope.stop()
	vi.useRealTimers()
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


describe('stale data', () => {
	it('gets new settings when the server refuses what the form allows', async () => {
		const form = setup({ ...input, start: '10:15', end: '11:15' })
		localStorage.setItem(STORAGE_KEY, JSON.stringify({
			bookings: [],
			settings: { ...DEFAULT_SETTINGS, slotStep: 60 },
			nextFailure: null
		}))

		expect(await form.submit()).toBeNull()
		await vi.waitFor(() => expect(form.errors.value).toMatchObject({ start: 'NOT_ALIGNED' }))
		expect(form.startOptions.value.map(option => option.time)).not.toContain('10:30')

		// The settings are shared by the whole app
		setDatabase()
		await useSettings().load()
	})

	it('reports that taken time is unknown and still saves', async () => {
		setDatabase([], 'load-error')
		const form = setup()

		await vi.waitFor(() => expect(form.listError.value?.code).toBe('SERVER_ERROR'))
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


describe('editing', () => {
	const original: TBooking = { id: 'a', ...input }

	beforeEach(() => setDatabase([original]))

	it('does not conflict with itself and saves the changes', async () => {
		const form = setup(original, original)
		form.setStart('10:30')
		form.fields.title = ''

		expect(form.errors.value).toEqual({})
		expect(await form.submit()).toEqual({ id: 'a', date: DATE, start: '10:30', end: '11:30' })
		expect(getBookings()).toHaveLength(1)
	})

	it('cannot be saved once the booking is deleted, whatever is changed', async () => {
		const form = setup(original, original)
		setDatabase([])

		expect(await form.submit()).toBeNull()
		expect(form.blocker.value).toBe('NOT_FOUND')

		form.fields.title = 'Another'
		expect(form.blocker.value).toBe('NOT_FOUND')
		expect(form.fields.title).toBe('Another')
	})

	it('is blocked when the booking starts while the form is open', async () => {
		// 09:59 in Bishkek
		vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: new Date(`${DATE}T03:59:00Z`) })
		const form = setup(original, original)
		vi.advanceTimersByTime(1000)
		expect(form.blocker.value).toBeNull()

		vi.advanceTimersByTime(60_000)
		expect(form.blocker.value).toBe('BOOKING_LOCKED')
		expect(await form.submit()).toBeNull()
	})
})