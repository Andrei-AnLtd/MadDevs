import { toMinutes, toTime } from './time'


// TYPES
/** Wall clock of some time zone */
export interface TZonedTime {
	date: string
	/** Minutes from midnight */
	minutes: number
}

export interface TLocalRange {
	date: string
	start: string
	end: string
}


// CONST
const MINUTE_MS = 60_000
const formatters = new Map<string, Intl.DateTimeFormat>()


// Creating a formatter is slow, and the clock asks for one every second
const getFormatter = (timeZone: string): Intl.DateTimeFormat => {
	let formatter = formatters.get(timeZone)

	if (!formatter) {
		formatter = new Intl.DateTimeFormat('en-US', {
			timeZone,
			hourCycle: 'h23',
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			hour: '2-digit',
			minute: '2-digit'
		})
		formatters.set(timeZone, formatter)
	}

	return formatter
}

export const getZonedTime = (instant: Date, timeZone: string): TZonedTime => {
	const parts = Object.fromEntries(
		getFormatter(timeZone).formatToParts(instant).map(part => [part.type, part.value])
	)

	return {
		date: `${parts.year}-${parts.month}-${parts.day}`,
		minutes: Number(parts.hour) * 60 + Number(parts.minute)
	}
}

/** Zone offset from UTC in milliseconds at the given moment: it changes with daylight saving time */
const getOffset = (instant: number, timeZone: string): number => {
	const { date, minutes } = getZonedTime(new Date(instant), timeZone)
	const wallClock = Date.parse(`${date}T00:00:00Z`) + minutes * MINUTE_MS

	return wallClock - Math.floor(instant / MINUTE_MS) * MINUTE_MS
}

export const getInstant = (date: string, time: string, timeZone: string): Date => {
	const wallClock = Date.parse(`${date}T00:00:00Z`) + toMinutes(time) * MINUTE_MS
	// The first pass uses the offset of a nearby moment, the second one corrects it around a DST switch
	const approximate = wallClock - getOffset(wallClock, timeZone)

	return new Date(wallClock - getOffset(approximate, timeZone))
}

/** Office time range on the user's clock, or null when both clocks show the same */
export const getLocalRange = (
	range: { date: string, start: string, end: string },
	officeZone: string,
	userZone: string
): TLocalRange | null => {
	const start = getZonedTime(getInstant(range.date, range.start, officeZone), userZone)
	const end = getZonedTime(getInstant(range.date, range.end, officeZone), userZone)

	if (start.date === range.date && toTime(start.minutes) === range.start) return null

	return {
		date: start.date,
		start: toTime(start.minutes),
		end: toTime(end.minutes)
	}
}