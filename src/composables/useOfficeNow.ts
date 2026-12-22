import { createSharedComposable, useIntervalFn, useNow } from '@vueuse/core'
import { computed } from 'vue'
import { useSettings } from '@/composables/useSettings'
import { getZonedTime, type TZonedTime } from '@/domain/officeTime'


/** Current office date and time. Shared, so the app has a single timer */
export const useOfficeNow = createSharedComposable(() => {
	// USE
	const now = useNow({ scheduler: callback => useIntervalFn(callback, 1000) })
	const { settings } = useSettings()


	// COMPUTED
	return computed<TZonedTime>(previous => {
		const next = getZonedTime(now.value, settings.value.timeZone)

		// The same object within a minute keeps the schedule from rendering every second
		return previous?.date === next.date && previous.minutes === next.minutes ? previous : next
	})
})