// CONST
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/


export const isTime = (value: unknown): value is string => typeof value === 'string' && TIME_PATTERN.test(value)

export const isDate = (value: unknown): value is string => {
	if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false

	// Rejects dates like 2026-02-30, which Date would silently move to March
	const date = new Date(`${value}T00:00:00Z`)
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/** '10:30' → 630 */
export const toMinutes = (time: string): number => {
	const [hours = 0, minutes = 0] = time.split(':').map(Number)

	return hours * 60 + minutes
}

/** 630 → '10:30' */
export const toTime = (minutes: number): string => {
	const pad = (value: number) => String(value).padStart(2, '0')

	return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}

export const addDays = (date: string, days: number): string => {
	const result = new Date(`${date}T00:00:00Z`)
	result.setUTCDate(result.getUTCDate() + days)

	return result.toISOString().slice(0, 10)
}