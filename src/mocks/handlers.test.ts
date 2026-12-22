import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TBooking } from '@/domain/booking'
import { DEFAULT_SETTINGS } from '@/domain/settings'
import { server } from './node'
import { STORAGE_KEY, type TDatabase } from './storage'


const TODAY = '2026-12-22'
const TOMORROW = '2026-12-23'

const setDatabase = (patch: Partial<TDatabase> = {}) => localStorage.setItem(STORAGE_KEY, JSON.stringify({
	bookings: [],
	settings: DEFAULT_SETTINGS,
	nextFailure: null,
	...patch
}))
const getDatabase = (): TDatabase => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')

const request = async (method: string, path: string, body?: unknown) => {
	const response = await fetch(`http://localhost${path}`, {
		method,
		body: body === undefined ? undefined : JSON.stringify(body)
	})
	const text = await response.text()

	return { status: response.status, body: text ? JSON.parse(text) : null }
}

const booking = (id: string, date: string, start: string, end: string): TBooking => ({ id, date, start, end })


beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
	// 10:07 in Bishkek
	vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-22T04:07:00Z') })
	setDatabase()
})
afterEach(() => vi.useRealTimers())
afterAll(() => server.close())


describe('GET /api/bookings', () => {
	it('returns bookings of the date in order', async () => {
		setDatabase({ bookings: [
			booking('b', TOMORROW, '12:00', '13:00'),
			booking('a', TOMORROW, '10:00', '11:00'),
			booking('c', TODAY, '15:00', '16:00')
		] })
		const { status, body } = await request('GET', `/api/bookings?date=${TOMORROW}`)

		expect(status).toBe(200)
		expect(body.map((item: TBooking) => item.id)).toEqual(['a', 'b'])
	})

	it('rejects a wrong date', async () => {
		expect(await request('GET', '/api/bookings?date=tomorrow'))
			.toEqual({ status: 422, body: { code: 'INVALID_FORMAT', field: 'date' } })
	})

	it.each(['{broken', '{"bookings":"none"}', ''])('starts with demo data when the storage has %j', async stored => {
		localStorage.setItem(STORAGE_KEY, stored)

		expect((await request('GET', `/api/bookings?date=${TODAY}`)).body).toHaveLength(3)
		expect((await request('GET', '/api/bookings?date=2026-12-25')).body).toEqual([])
	})
})


describe('POST /api/bookings', () => {
	it('creates a booking with known fields only', async () => {
		const { status, body } = await request('POST', '/api/bookings', {
			id: 'mine', admin: true, date: TOMORROW, start: '10:00', end: '11:00', title: '  Sync  '
		})

		expect(status).toBe(201)
		expect(body).toEqual({ id: expect.any(String), date: TOMORROW, start: '10:00', end: '11:00', title: 'Sync' })
		expect(body.id).not.toBe('mine')
		expect(getDatabase().bookings).toEqual([body])
	})

	it.each([
		['INVALID_FORMAT', 'start', { start: 10 }],
		['OUT_OF_WORKDAY', 'start', { start: '08:00', end: '09:30' }],
		['END_BEFORE_START', 'end', { end: '10:00' }],
		['TOO_SHORT', 'end', { end: '10:15' }],
		['TOO_LONG', 'end', { end: '12:15' }],
		['NOT_ALIGNED', 'start', { start: '10:05' }],
		['IN_PAST', 'date', { date: '2026-12-21' }],
		['IN_PAST', 'start', { date: TODAY, start: '09:45', end: '10:30' }]
	])('answers 422 %s for %s', async (code, field, patch) => {
		expect(await request('POST', '/api/bookings', { date: TOMORROW, start: '10:00', end: '11:00', ...patch }))
			.toEqual({ status: 422, body: { code, field } })
		expect(getDatabase().bookings).toEqual([])
	})

	it('answers 422 for an unreadable body', async () => {
		expect((await request('POST', '/api/bookings')).status).toBe(422)
	})

	it('answers 409 for taken time and allows touching borders', async () => {
		setDatabase({ bookings: [booking('a', TOMORROW, '10:00', '11:00')] })

		expect(await request('POST', '/api/bookings', { date: TOMORROW, start: '10:30', end: '11:30' }))
			.toEqual({ status: 409, body: { code: 'CONFLICT', field: 'start' } })
		expect((await request('POST', '/api/bookings', { date: TOMORROW, start: '11:00', end: '12:00' })).status).toBe(201)
	})

	it('allows the current slot', async () => {
		expect((await request('POST', '/api/bookings', { date: TODAY, start: '10:00', end: '10:30' })).status).toBe(201)
	})
})


describe('PATCH and DELETE /api/bookings/:id', () => {
	const upcoming = booking('upcoming', TOMORROW, '10:00', '11:00')
	const active = booking('active', TODAY, '10:00', '11:00')
	const finished = booking('finished', TODAY, '09:00', '10:00')

	beforeEach(() => setDatabase({ bookings: [upcoming, active, finished] }))

	it('changes only the given fields', async () => {
		expect(await request('PATCH', '/api/bookings/upcoming', { end: '11:30' }))
			.toEqual({ status: 200, body: { ...upcoming, end: '11:30' } })
	})

	it('deletes a booking', async () => {
		expect((await request('DELETE', '/api/bookings/upcoming')).status).toBe(204)
		expect(getDatabase().bookings.map(item => item.id)).toEqual(['active', 'finished'])
	})

	it.each(['active', 'finished'])('does not touch the %s booking', async id => {
		const expected = { status: 422, body: { code: 'BOOKING_LOCKED' } }

		expect(await request('PATCH', `/api/bookings/${id}`, { title: 'New' })).toEqual(expected)
		expect(await request('DELETE', `/api/bookings/${id}`)).toEqual(expected)
		expect(getDatabase().bookings).toHaveLength(3)
	})

	it('answers 404 for a missing booking', async () => {
		const expected = { status: 404, body: { code: 'NOT_FOUND' } }

		expect(await request('PATCH', '/api/bookings/none', {})).toEqual(expected)
		expect(await request('DELETE', '/api/bookings/none')).toEqual(expected)
	})

	it('forbids moving to another date when the setting is off', async () => {
		await request('PATCH', '/api/settings', { allowDateChange: false })

		expect(await request('PATCH', '/api/bookings/upcoming', { date: '2026-12-24' }))
			.toEqual({ status: 422, body: { code: 'DATE_CHANGE_DISABLED', field: 'date' } })
	})
})


describe('/api/settings', () => {
	it('saves a part of the settings', async () => {
		expect(await request('PATCH', '/api/settings', { slotStep: 30, extra: 1 }))
			.toEqual({ status: 200, body: { ...DEFAULT_SETTINGS, slotStep: 30 } })
		expect((await request('GET', '/api/settings')).body.slotStep).toBe(30)
	})

	it.each([{ slotStep: 7 }, { timeZone: 'Mars/Base' }, { allowDateChange: 'yes' }])('rejects %j', async patch => {
		expect(await request('PATCH', '/api/settings', patch)).toEqual({ status: 422, body: { code: 'INVALID_SETTINGS' } })
	})

	it('applies the time zone to the past time check', async () => {
		const body = { date: TODAY, start: '10:00', end: '11:00' }
		await request('PATCH', '/api/settings', { timeZone: 'Asia/Tokyo' })

		// 13:07 in Tokyo
		expect((await request('POST', '/api/bookings', body)).body).toEqual({ code: 'IN_PAST', field: 'start' })
	})
})


describe('one-time failures', () => {
	const input = { date: TOMORROW, start: '10:00', end: '11:00' }

	it('conflict puts somebody else into the chosen time', async () => {
		await request('POST', '/api/__mock/next-failure', { type: 'conflict' })

		expect((await request('POST', '/api/bookings', input)).status).toBe(409)
		expect((await request('GET', `/api/bookings?date=${TOMORROW}`)).body).toMatchObject([input])
		expect((await request('POST', '/api/bookings', { ...input, start: '11:00', end: '12:00' })).status).toBe(201)
	})

	it('conflict waits until an edited booking moves to other time', async () => {
		setDatabase({ bookings: [booking('a', TOMORROW, '10:00', '11:00')], nextFailure: 'conflict' })

		expect((await request('PATCH', '/api/bookings/a', { end: '11:30' })).status).toBe(200)
		expect((await request('PATCH', '/api/bookings/a', { start: '14:00', end: '15:00' })).status).toBe(409)
		expect(getDatabase().bookings).toMatchObject([{ id: 'a', start: '10:00' }, { start: '14:00', end: '15:00' }])
	})

	it('save-error and load-error answer 500 once', async () => {
		await request('POST', '/api/__mock/next-failure', { type: 'save-error' })
		expect(await request('POST', '/api/bookings', input)).toEqual({ status: 500, body: { code: 'SERVER_ERROR' } })
		expect((await request('POST', '/api/bookings', input)).status).toBe(201)

		await request('POST', '/api/__mock/next-failure', { type: 'load-error' })
		expect((await request('GET', `/api/bookings?date=${TOMORROW}`)).status).toBe(500)
		expect((await request('GET', `/api/bookings?date=${TOMORROW}`)).status).toBe(200)
	})
})