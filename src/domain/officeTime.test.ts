// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { getInstant, getLocalRange, getZonedTime } from './officeTime'


const range = (date: string, start: string, end: string) => ({ date, start, end })


describe('getZonedTime', () => {
	it('gives different dates for the office and the user at the same moment', () => {
		const instant = new Date('2026-12-22T17:30:00Z')

		expect(getZonedTime(instant, 'Asia/Bishkek')).toEqual({ date: '2026-12-22', minutes: 23 * 60 + 30 })
		expect(getZonedTime(instant, 'Asia/Tokyo')).toEqual({ date: '2026-12-23', minutes: 2 * 60 + 30 })
	})

	it('reports midnight as the start of the day', () => {
		expect(getZonedTime(new Date('2026-12-22T18:00:00Z'), 'Asia/Bishkek')).toEqual({ date: '2026-12-23', minutes: 0 })
	})
})


describe('getInstant', () => {
	it('uses the zone offset', () => {
		expect(getInstant('2026-12-22', '10:00', 'Asia/Bishkek').toISOString()).toBe('2026-12-22T04:00:00.000Z')
	})

	// New York switches to daylight saving time on 2026-03-08 at 02:00
	it.each([
		['2026-03-07', '2026-03-07T14:00:00.000Z'],
		['2026-03-08', '2026-03-08T13:00:00.000Z'],
		['2026-11-01', '2026-11-01T14:00:00.000Z']
	])('takes the offset of the booking date: %s', (date, expected) => {
		expect(getInstant(date, '09:00', 'America/New_York').toISOString()).toBe(expected)
	})
})


describe('getLocalRange', () => {
	it('converts office time to the user zone', () => {
		expect(getLocalRange(range('2026-12-22', '10:00', '11:00'), 'Asia/Bishkek', 'Asia/Tokyo'))
			.toEqual(range('2026-12-22', '13:00', '14:00'))
	})

	it('moves to another day when needed', () => {
		expect(getLocalRange(range('2026-12-22', '09:00', '10:00'), 'Asia/Tokyo', 'America/New_York'))
			.toEqual(range('2026-12-21', '19:00', '20:00'))
	})

	it('returns null when the clocks match, even in different zones', () => {
		expect(getLocalRange(range('2026-12-22', '10:00', '11:00'), 'Asia/Bishkek', 'Asia/Bishkek')).toBeNull()
		expect(getLocalRange(range('2026-12-22', '10:00', '11:00'), 'Asia/Bishkek', 'Asia/Dhaka')).toBeNull()
	})
})