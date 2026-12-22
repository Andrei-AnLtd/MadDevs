// CONST
export const SLOT_STEPS = [15, 30, 60] as const

export const TIME_ZONES = [
	'Europe/London',
	'Europe/Berlin',
	'Europe/Belgrade',
	'Europe/Istanbul',
	'Europe/Moscow',
	'Asia/Tbilisi',
	'Asia/Dubai',
	'Asia/Tashkent',
	'Asia/Almaty',
	'Asia/Bishkek',
	'Asia/Bangkok',
	'Asia/Singapore',
	'Asia/Tokyo',
	'America/New_York',
	'America/Los_Angeles'
] as const


// TYPES
export type TSlotStep = typeof SLOT_STEPS[number]
export type TTimeZone = typeof TIME_ZONES[number]

export interface TSettings {
	slotStep: TSlotStep
	timeZone: TTimeZone
	allowDateChange: boolean
}


export const DEFAULT_SETTINGS: TSettings = {
	slotStep: 15,
	timeZone: 'Asia/Bishkek',
	allowDateChange: true
}


export const isSettings = (value: unknown): value is TSettings => {
	if (typeof value !== 'object' || value === null) return false

	const { slotStep, timeZone, allowDateChange } = value as Record<string, unknown>

	return SLOT_STEPS.some(step => step === slotStep)
		&& TIME_ZONES.some(zone => zone === timeZone)
		&& typeof allowDateChange === 'boolean'
}