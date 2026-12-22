import { useEventBus } from '@vueuse/core'
import { onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue'
import { bookingsApi } from '@/api/bookingsApi'
import { toApiError, type ApiError } from '@/api/httpClient'
import type { TBooking, TBookingInput } from '@/domain/booking'
import { isDate } from '@/domain/time'


/** Bookings of one date. Reloads when the date changes and after any change made through useBookingActions */
export const useBookings = (date: Readonly<Ref<string>>) => {
	// USE
	const busChanged = useEventBus<void>('bookings:changed')


	// DATA
	/** null until the current date is loaded */
	const items = shallowRef<TBooking[] | null>(null)
	const loading = ref(false)
	const error = shallowRef<ApiError | null>(null)
	let controller: AbortController | undefined


	// METHODS
	const refresh = async (): Promise<void> => {
		// A late answer must not replace a newer one
		controller?.abort()
		error.value = null

		if (!isDate(date.value)) {
			loading.value = false
			return
		}

		const { signal } = controller = new AbortController()
		loading.value = true

		try {
			const bookings = await bookingsApi.getList(date.value, signal)
			if (!signal.aborted) items.value = bookings
		} catch (cause) {
			if (!signal.aborted) error.value = toApiError(cause)
		} finally {
			if (!signal.aborted) loading.value = false
		}
	}


	// EVENTS
	busChanged.on(refresh)
	onScopeDispose(() => controller?.abort())


	// WATCHES
	watch(date, () => {
		items.value = null
		refresh()
	}, { immediate: true, flush: 'sync' })


	return { items, loading, error, refresh }
}


/** Changes bookings and tells every open list to reload. Throws ApiError */
export const useBookingActions = () => {
	// USE
	const busChanged = useEventBus<void>('bookings:changed')


	// METHODS
	const run = async <T>(action: () => Promise<T>): Promise<T> => {
		try {
			const result = await action()
			busChanged.emit()

			return result
		} catch (cause) {
			const error = toApiError(cause)
			// These answers mean that the list on the screen is out of date
			if (['CONFLICT', 'NOT_FOUND', 'BOOKING_LOCKED'].includes(error.code)) busChanged.emit()

			throw error
		}
	}

	const create = (input: TBookingInput) => run(() => bookingsApi.create(input))
	const update = (id: string, input: TBookingInput) => run(() => bookingsApi.update(id, input))
	const remove = (id: string) => run(() => bookingsApi.remove(id))


	return { create, update, remove }
}