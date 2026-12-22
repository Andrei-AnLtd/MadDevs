// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { TApiErrorCode } from '@/api/httpClient'
import { TIME_ZONES } from '@/domain/settings'
import ru from './ru.json'


describe('ru.json', () => {
	it('has a text for every error code', () => {
		// Fails to compile when a code has no text
		const texts: Record<TApiErrorCode, string> = ru.Errors

		expect(Object.values(texts).every(Boolean)).toBe(true)
	})

	it('has a name for every time zone', () => {
		const names: Record<string, string> = ru.TimeZones

		expect(TIME_ZONES.filter(zone => !names[zone.split('/')[1] ?? ''])).toEqual([])
	})
})