// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { TBooking, TBookingInput } from './booking'
import { getBookingStatus, hasOverlap, validateBooking, type TValidationContext } from './bookingRules'
import { DEFAULT_SETTINGS, type TSettings } from './settings'
import { toMinutes } from './time'


const TODAY = '2026-12-22'
const TOMORROW = '2026-12-23'

const at = (time: string, date = TODAY) => ({ date, minutes: toMinutes(time) })
const settings = (patch: Partial<TSettings> = {}): TSettings => ({ ...DEFAULT_SETTINGS, ...patch })
const input = (start: string, end: string, date = TOMORROW): TBookingInput => ({ date, start, end })
const booking = (start: string, end: string, date = TOMORROW, id = 'a'): TBooking => ({ id, date, start, end })

const codes = (value: TBookingInput, context: Partial<TValidationContext> = {}) => validateBooking(value, {
	bookings: [],
	settings: settings(),
	now: at('10:07'),
	...context
}).map(({ code, field }) => `${code}:${field}`)


describe('working day', () => {
	it('allows both borders', () => {
		expect(codes(input('09:00', '10:00'))).toEqual([])
		expect(codes(input('17:00', '18:00'))).toEqual([])
	})

	it('rejects time outside of it', () => {
		expect(codes(input('08:45', '09:30'))).toEqual(['OUT_OF_WORKDAY:start'])
		expect(codes(input('17:30', '18:15'))).toEqual(['OUT_OF_WORKDAY:end'])
	})
})


describe('duration', () => {
	it.each([
		['10:15', ['TOO_SHORT:end']],
		['10:30', []],
		['12:00', []],
		['12:15', ['TOO_LONG:end']],
		['10:00', ['END_BEFORE_START:end']],
		['09:30', ['END_BEFORE_START:end']]
	])('from 10:00 to %s', (end, expected) => {
		expect(codes(input('10:00', end))).toEqual(expected)
	})
})


describe('format', () => {
	it('reports only unreadable fields', () => {
		expect(codes({ date: '2026-02-30', start: '', end: '25:00' }))
			.toEqual(['INVALID_FORMAT:date', 'INVALID_FORMAT:start', 'INVALID_FORMAT:end'])
	})
})


describe('overlap', () => {
	const existing = booking('10:00', '11:00')

	it.each([
		['partial from the left', '09:30', '10:30', true],
		['partial from the right', '10:30', '11:30', true],
		['inside', '10:15', '10:45', true],
		['around', '09:30', '11:30', true],
		['equal', '10:00', '11:00', true],
		['touching the start', '09:00', '10:00', false],
		['touching the end', '11:00', '12:00', false]
	])('%s', (_, start, end, expected) => {
		expect(hasOverlap(existing, input(start, end))).toBe(expected)
		expect(codes(input(start, end), { bookings: [existing] })).toEqual(expected ? ['CONFLICT:start'] : [])
	})

	it('ignores other dates', () => {
		expect(codes(input('10:00', '11:00', '2026-12-24'), { bookings: [existing] })).toEqual([])
	})

	it('does not compare an edited booking with itself', () => {
		const bookings = [existing, booking('12:00', '13:00', TOMORROW, 'b')]

		expect(codes(input('10:30', '11:30'), { bookings, original: existing })).toEqual([])
		expect(codes(input('11:30', '12:30'), { bookings, original: existing })).toEqual(['CONFLICT:start'])
	})
})


describe('past time', () => {
	it.each([
		['10:07', 15, '10:00', true],
		['10:14', 15, '10:00', true],
		['10:15', 15, '10:00', false],
		['10:07', 15, '09:45', false],
		['10:15', 30, '10:00', true],
		['10:30', 30, '10:00', false],
		['10:59', 60, '10:00', true],
		['11:00', 60, '10:00', false]
	] as const)('at %s with step %i the slot %s is available: %s', (now, slotStep, start, isAvailable) => {
		const result = codes(input(start, '11:00', TODAY), { now: at(now), settings: settings({ slotStep }) })

		expect(result.includes('IN_PAST:start')).toBe(!isAvailable)
	})

	it('rejects a past date', () => {
		expect(codes(input('10:00', '11:00', '2026-12-21'))).toEqual(['IN_PAST:date'])
	})
})


describe('step', () => {
	it('is counted from the start of the working day', () => {
		expect(codes(input('10:15', '11:00'))).toEqual([])
		expect(codes(input('10:15', '11:00'), { settings: settings({ slotStep: 30 }) })).toEqual(['NOT_ALIGNED:start'])
		expect(codes(input('10:05', '11:05'))).toEqual(['NOT_ALIGNED:start', 'NOT_ALIGNED:end'])
	})

	it('is not checked while an old booking keeps its time', () => {
		const original = booking('10:15', '11:15')
		const context = { original, bookings: [original], settings: settings({ slotStep: 60 }) }

		expect(codes({ ...input('10:15', '11:15'), title: 'New title' }, context)).toEqual([])
		expect(codes(input('10:15', '12:00'), context)).toEqual(['NOT_ALIGNED:start'])
	})
})


describe('moving to another date', () => {
	const original = booking('10:00', '11:00')
	const moved = input('10:00', '11:00', '2026-12-24')

	it('depends on the setting', () => {
		expect(codes(moved, { original })).toEqual([])
		expect(codes(moved, { original, settings: settings({ allowDateChange: false }) })).toEqual(['DATE_CHANGE_DISABLED:date'])
	})

	it('does not limit new bookings', () => {
		expect(codes(moved, { settings: settings({ allowDateChange: false }) })).toEqual([])
	})
})


describe('getBookingStatus', () => {
	it.each([
		['09:59', 'upcoming'],
		['10:00', 'active'],
		['10:59', 'active'],
		['11:00', 'finished']
	])('at %s it is %s', (now, expected) => {
		expect(getBookingStatus(booking('10:00', '11:00', TODAY), at(now))).toBe(expected)
	})

	it('compares dates first', () => {
		expect(getBookingStatus(booking('09:00', '10:00', TOMORROW), at('17:00'))).toBe('upcoming')
		expect(getBookingStatus(booking('17:00', '18:00', '2026-12-21'), at('09:00'))).toBe('finished')
	})
})