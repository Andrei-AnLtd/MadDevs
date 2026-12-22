// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { addDays, isDate, isTime, toMinutes, toTime } from './time'


describe('time', () => {
	it('converts time to minutes and back', () => {
		expect(toMinutes('10:30')).toBe(630)
		expect(toTime(630)).toBe('10:30')
		expect(toTime(540)).toBe('09:00')
	})

	it.each(['2026-02-30', '2026-13-01', '26-01-01', '2026-1-1', '', null, 5])('rejects %s as a date', value => {
		expect(isDate(value)).toBe(false)
	})

	it.each(['24:00', '9:00', '10:60', '10:00:00', '', null])('rejects %s as a time', value => {
		expect(isTime(value)).toBe(false)
	})

	it('accepts valid values', () => {
		expect(isDate('2028-02-29')).toBe(true)
		expect(isTime('00:00')).toBe(true)
	})

	it('moves a date across months and years', () => {
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
		expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
	})
})