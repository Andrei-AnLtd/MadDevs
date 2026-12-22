import { http, HttpResponse } from 'msw/http'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@/domain/settings'
import { server } from '@/mocks/node'
import { useSettings } from './useSettings'


beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => localStorage.clear())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())


describe('useSettings', () => {
	it('is not loaded after a failure and recovers', async () => {
		const { isLoaded, error, load } = useSettings()
		server.use(http.get('*/api/settings', () => HttpResponse.error(), { once: true }))

		expect(await load()).toBe(false)
		expect([isLoaded.value, error.value?.code]).toEqual([false, 'NETWORK'])

		expect(await load()).toBe(true)
		expect([isLoaded.value, error.value]).toEqual([true, null])
	})

	it('shares saved values and keeps them after a rejected change', async () => {
		const { save, error } = useSettings()
		expect(await save({ slotStep: 30 })).toBe(true)
		expect(useSettings().settings.value).toEqual({ ...DEFAULT_SETTINGS, slotStep: 30 })

		expect(await save({ slotStep: 7 as never })).toBe(false)
		expect(error.value?.code).toBe('INVALID_SETTINGS')
		expect(useSettings().settings.value.slotStep).toBe(30)
	})
})