import { http, HttpResponse } from 'msw/http'
import { delay } from 'msw/utils/delay'
import { effectScope, ref, type EffectScope } from 'vue'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/domain/settings'
import { server } from '@/mocks/node'
import { STORAGE_KEY } from '@/mocks/storage'
import { useBookingActions, useBookings } from './useBookings'


// CONST
// Far enough to stay in the future
const DATE = '2090-01-02'
const OTHER_DATE = '2090-01-03'
const booking = { id: 'a', date: DATE, start: '10:00', end: '11:00' }

let scope: EffectScope

const setup = (initial = DATE) => {
	const date = ref(initial)

	return { date, ...scope.run(() => ({ ...useBookings(date), actions: useBookingActions() }))! }
}


beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
	scope = effectScope()
	localStorage.setItem(STORAGE_KEY, JSON.stringify({ bookings: [booking], settings: DEFAULT_SETTINGS, nextFailure: null }))
})
afterEach(() => {
	scope.stop()
	server.resetHandlers()
})
afterAll(() => server.close())


describe('useBookings', () => {
	it('loads bookings of the date', async () => {
		const { items, loading } = setup()
		expect([items.value, loading.value]).toEqual([null, true])

		await vi.waitFor(() => expect(loading.value).toBe(false))
		expect(items.value).toEqual([booking])
	})

	it('ignores a late answer after a quick change of the date', async () => {
		server.use(http.get('*/api/bookings', async ({ request }) => {
			const date = new URL(request.url).searchParams.get('date')
			await delay(date === DATE ? 80 : 10)

			return HttpResponse.json([{ ...booking, id: date }])
		}))
		const { date, items, loading } = setup()
		date.value = OTHER_DATE
		expect(items.value).toBeNull()

		await vi.waitFor(() => expect(loading.value).toBe(false))
		await delay(120)
		expect(items.value).toMatchObject([{ id: OTHER_DATE }])
	})

	it('reports an error, keeps loaded bookings and recovers', async () => {
		const { items, loading, error, refresh } = setup()
		await vi.waitFor(() => expect(loading.value).toBe(false))

		server.use(http.get('*/api/bookings', () => HttpResponse.error(), { once: true }))
		await refresh()
		expect(error.value?.code).toBe('NETWORK')
		expect(items.value).toEqual([booking])

		await refresh()
		expect(error.value).toBeNull()
	})

	it('does not send requests without a valid date', async () => {
		const { items, loading } = setup('')

		expect([items.value, loading.value]).toEqual([null, false])
	})
})


describe('useBookingActions', () => {
	it('reloads the list after every change', async () => {
		const { items, actions } = setup()

		const created = await actions.create({ date: DATE, start: '12:00', end: '13:00' })
		await vi.waitFor(() => expect(items.value).toHaveLength(2))

		await actions.update(created.id, { date: DATE, start: '14:00', end: '15:00' })
		await vi.waitFor(() => expect(items.value?.at(-1)?.start).toBe('14:00'))

		await actions.remove(created.id)
		await vi.waitFor(() => expect(items.value).toHaveLength(1))
	})

	it('reloads the list after a conflict and passes the error on', async () => {
		const { items, loading, actions } = setup()
		await vi.waitFor(() => expect(loading.value).toBe(false))
		const before = items.value

		await expect(actions.create({ date: DATE, start: '10:30', end: '11:30' })).rejects.toMatchObject({ code: 'CONFLICT' })
		await vi.waitFor(() => expect(items.value).not.toBe(before))
	})
})