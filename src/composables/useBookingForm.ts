import { computed, reactive, ref, shallowRef, toRef, watch } from 'vue'
import { toApiError, type ApiError } from '@/api/httpClient'
import { useBookingActions, useBookings } from '@/composables/useBookings'
import { useOfficeNow } from '@/composables/useOfficeNow'
import { useSettings } from '@/composables/useSettings'
import type { TBooking, TBookingField, TBookingInput, TRuleCode } from '@/domain/booking'
import { getBookingStatus, validateBooking } from '@/domain/bookingRules'
import { getEndOptions, getStartOptions, isCurrentSlot, pickEnd, type TSlotContext, type TTimeOption } from '@/domain/slots'
import { isDate, toMinutes } from '@/domain/time'


/**
 * State of the booking form. Entered values are changed only by the user, never by a server answer.
 * With `original` the form edits that booking, without it creates a new one.
 */
export const useBookingForm = (initial: TBookingInput, original?: TBooking) => {
	// DATA
	const fields = reactive({ title: '', ...initial })
	const loading = ref(false)
	const serverError = shallowRef<ApiError | null>(null)
	const isDeleted = ref(false)


	// USE
	const { settings, load: loadSettings } = useSettings()
	const now = useOfficeNow()
	// The form date may differ from the date on the page, so the form needs its own list
	const { items, error: listError } = useBookings(toRef(fields, 'date'))
	const actions = useBookingActions()


	// METHODS
	/** Moves the start and keeps the duration when the new place allows it */
	const setStart = (start: string) => {
		const duration = toMinutes(fields.end) - toMinutes(fields.start)

		fields.start = start
		fields.end = pickEnd(slotContext.value, start, duration) ?? fields.end
	}

	const submit = async (): Promise<TBooking | null> => {
		if (loading.value || blocker.value || violations.value.length) return null

		const { date, start, end, title } = fields
		loading.value = true
		serverError.value = null

		try {
			const input = { date, start, end, title }

			return await (original ? actions.update(original.id, input) : actions.create(input))
		} catch (cause) {
			serverError.value = toApiError(cause)
			if (serverError.value.code === 'NOT_FOUND') isDeleted.value = true
			// The form has just checked the same rules, so its settings must be out of date
			if (serverError.value.status === 422) loadSettings()
			return null
		} finally {
			loading.value = false
		}
	}


	// COMPUTED
	const bookings = computed(() => items.value ?? [])
	const slotContext = computed<TSlotContext>(() => ({
		date: fields.date,
		bookings: bookings.value,
		step: settings.value.slotStep,
		now: now.value,
		excludedId: original?.id
	}))
	const violations = computed(() => validateBooking(fields, {
		bookings: bookings.value,
		settings: settings.value,
		now: now.value,
		original
	}))
	const errors = computed(() => {
		const result: Partial<Record<TBookingField, TRuleCode>> = {}
		for (const { code, field } of violations.value) result[field] ??= code

		return result
	})

	// Without a date nothing is known about its slots
	const forDate = (options: TTimeOption[]) =>
		isDate(fields.date) ? options : options.map(option => ({ ...option, reason: null }))
	const startOptions = computed(() => forDate(getStartOptions(slotContext.value, fields.start)))
	const endOptions = computed(() => forDate(getEndOptions(slotContext.value, fields.start, fields.end)))

	/** Why the booking cannot be saved whatever the user enters */
	const blocker = computed(() => {
		if (isDeleted.value) return 'NOT_FOUND'
		if (original && getBookingStatus(original, now.value) !== 'upcoming') return 'BOOKING_LOCKED'

		return null
	})
	const isDateLocked = computed(() => !!original && !settings.value.allowDateChange)

	const startsNow = computed(() =>
		!blocker.value && !violations.value.length && isCurrentSlot(fields.date, fields.start, now.value)
	)


	// WATCHES
	// A server answer is about the values that were sent
	watch(fields, () => {
		serverError.value = null
	}, { flush: 'sync' })


	return {
		fields,
		loading,
		serverError,
		listError,
		errors,
		blocker,
		isDateLocked,
		startOptions,
		endOptions,
		startsNow,
		setStart,
		submit
	}
}