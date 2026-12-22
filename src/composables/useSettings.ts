import { createGlobalState } from '@vueuse/core'
import { ref, shallowRef } from 'vue'
import { toApiError, type ApiError } from '@/api/httpClient'
import { settingsApi } from '@/api/settingsApi'
import { DEFAULT_SETTINGS, type TSettings } from '@/domain/settings'


/** Office settings, shared by the whole app */
export const useSettings = createGlobalState(() => {
	// DATA
	const settings = shallowRef<TSettings>(DEFAULT_SETTINGS)
	const isLoaded = ref(false)
	const loading = ref(false)
	const error = shallowRef<ApiError | null>(null)


	// METHODS
	const run = async (action: () => Promise<TSettings>): Promise<boolean> => {
		loading.value = true
		error.value = null

		try {
			settings.value = await action()
			isLoaded.value = true
			return true
		} catch (cause) {
			error.value = toApiError(cause)
			return false
		} finally {
			loading.value = false
		}
	}

	/** Both return false on failure and put the reason into `error` */
	const load = () => run(settingsApi.get)
	const save = (patch: Partial<TSettings>) => run(() => settingsApi.update(patch))


	return { settings, isLoaded, loading, error, load, save }
})