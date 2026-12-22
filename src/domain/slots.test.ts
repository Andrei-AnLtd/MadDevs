// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { TBooking } from './booking'
import { validateBooking } from './bookingRules'
import { DEFAULT_SETTINGS, SLOT_STEPS } from './settings'
import {
	buildDayIntervals,
	getEndOptions,
	getStartOptions,
	isCurrentSlot,
	pickEnd,
	type TSlotContext,
	type TTimeOption
} from './slots'
import { toMinutes } from './time'


const TODAY = '2026-12-22'
const TOMORROW = '2026-12-23'

const at = (time: string, date = TODAY) => ({ date, minutes: toMinutes(time) })
const booking = (start: string, end: string, date = TOMORROW, id = start): TBooking => ({ id, date, start, end })
const context = (patch: Partial<TSlotContext> = {}): TSlotContext => ({
	date: TOMORROW,
	bookings: [],
	step: 15,
	now: at('10:07'),
	...patch
})
const available = (options: TTimeOption[]) => options.filter(option => !option.reason).map(option => option.time)
const describeDay = (patch: Partial<TSlotContext>) => buildDayIntervals(context(patch)).map(item => {
	const range = `${item.type} ${item.start}-${item.end}`
	if (item.type === 'booking') return `${range} ${item.status}`
	if (item.type === 'free') return `${range} → ${item.suggestion ? `${item.suggestion.start}-${item.suggestion.end}` : 'none'}`

	return range
})


describe('getStartOptions', () => {
	it('covers the working day and leaves room for the shortest booking', () => {
		const quarter = getStartOptions(context())
		const hour = getStartOptions(context({ step: 60 }))

		expect([quarter[0]?.time, quarter.at(-1)?.time]).toEqual(['09:00', '17:30'])
		expect([hour[0]?.time, hour.at(-1)?.time]).toEqual(['09:00', '17:00'])
	})

	it('explains why a time is unavailable', () => {
		const options = getStartOptions(context({ date: TODAY, bookings: [booking('11:00', '12:00', TODAY)] }))
		const reasons = Object.fromEntries(options.map(option => [option.time, option.reason]))

		expect(reasons).toMatchObject({
			'09:45': 'past',
			'10:00': null,
			'10:30': null,
			'10:45': 'busy',
			'11:45': 'busy',
			'12:00': null
		})
	})

	it('keeps the time of an edited booking available and in the list', () => {
		const edited = booking('10:15', '11:15')
		const options = getStartOptions(context({ step: 60, bookings: [edited], excludedId: edited.id }), '10:15')

		expect(available(options)).toContain('10:15')
		expect(available(options)).toContain('10:00')
	})
})


describe('getEndOptions', () => {
	it('is limited by the duration', () => {
		const options = getEndOptions(context(), '10:00').map(option => option.time)

		expect([options[0], options.at(-1)]).toEqual(['10:30', '12:00'])
	})

	it('is limited by the end of the day', () => {
		expect(getEndOptions(context(), '17:15').map(option => option.time)).toEqual(['17:45', '18:00'])
	})

	it('is limited by the next booking', () => {
		expect(available(getEndOptions(context({ bookings: [booking('11:00', '12:00')] }), '10:00')))
			.toEqual(['10:30', '10:45', '11:00'])
	})
})


describe('pickEnd', () => {
	it('keeps the duration when it fits', () => {
		expect(pickEnd(context(), '10:00', 90)).toBe('11:30')
	})

	it('shortens it before the next booking', () => {
		expect(pickEnd(context({ bookings: [booking('10:45', '12:00')] }), '10:00', 90)).toBe('10:45')
	})

	it('returns null when nothing fits', () => {
		expect(pickEnd(context({ bookings: [booking('10:15', '12:00')] }), '10:00')).toBeNull()
	})
})


describe('buildDayIntervals', () => {
	it('shows an empty day as one free interval', () => {
		expect(describeDay({})).toEqual(['free 09:00-18:00 → 09:00-10:00'])
	})

	it('shows a fully booked day without free time', () => {
		const bookings = ['09:00', '11:00', '13:00', '15:00'].map(start => booking(start, `${toMinutes(start) / 60 + 2}:00`))
		bookings.push(booking('17:00', '18:00'))

		expect(describeDay({ bookings }).every(item => item.startsWith('booking'))).toBe(true)
	})

	it('has nothing to book on a past date', () => {
		expect(describeDay({ date: '2026-12-21', bookings: [booking('10:00', '11:00', '2026-12-21')] })).toEqual([
			'past 09:00-10:00',
			'booking 10:00-11:00 finished',
			'past 11:00-18:00'
		])
	})

	it('starts free time today from the current slot', () => {
		expect(describeDay({ date: TODAY, bookings: [booking('12:00', '13:00', TODAY)] })).toEqual([
			'past 09:00-10:00',
			'free 10:00-12:00 → 10:00-11:00',
			'booking 12:00-13:00 upcoming',
			'free 13:00-18:00 → 13:00-14:00'
		])
	})

	it('has nothing to book after work and everything before it', () => {
		expect(describeDay({ date: TODAY, now: at('19:00') })).toEqual(['past 09:00-18:00'])
		expect(describeDay({ date: TODAY, now: at('07:00') })).toEqual(['free 09:00-18:00 → 09:00-10:00'])
	})

	it('does not offer a gap that is too short', () => {
		expect(describeDay({ bookings: [booking('09:00', '10:00'), booking('10:15', '11:00')] })[1])
			.toBe('free 10:00-10:15 → none')
	})

	it('aligns suggestions next to bookings made with another step', () => {
		expect(describeDay({ step: 60, bookings: [booking('09:15', '10:15')] })).toEqual([
			'free 09:00-09:15 → none',
			'booking 09:15-10:15 upcoming',
			'free 10:15-18:00 → 11:00-12:00'
		])
	})

	it('only suggests time that passes validation', () => {
		const bookings = [booking('10:15', '11:00', TODAY), booking('11:45', '13:15', TODAY), booking('15:30', '17:15', TODAY)]

		for (const step of SLOT_STEPS) {
			for (let minutes = 8 * 60; minutes <= 18 * 60; minutes += 7) {
				const now = { date: TODAY, minutes }

				for (const item of buildDayIntervals(context({ date: TODAY, bookings, step, now }))) {
					if (item.type !== 'free' || !item.suggestion) continue

					expect(validateBooking({ date: TODAY, ...item.suggestion }, {
						bookings,
						now,
						settings: { ...DEFAULT_SETTINGS, slotStep: step }
					})).toEqual([])
				}
			}
		}
	})
})


describe('isCurrentSlot', () => {
	it('is true once the start has come', () => {
		expect(isCurrentSlot(TODAY, '10:00', at('10:07'))).toBe(true)
		expect(isCurrentSlot(TODAY, '10:15', at('10:07'))).toBe(false)
		expect(isCurrentSlot(TOMORROW, '10:00', at('10:07'))).toBe(false)
	})
})