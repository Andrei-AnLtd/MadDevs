// TYPES
export interface TBooking {
	id: string
	/** Office date, YYYY-MM-DD */
	date: string
	/** Office time, HH:mm */
	start: string
	/** Office time, HH:mm */
	end: string
	title?: string
}

export type TBookingInput = Omit<TBooking, 'id'>

export type TBookingField = 'date' | 'start' | 'end'

export type TBookingStatus = 'upcoming' | 'active' | 'finished'

export type TRuleCode =
	| 'INVALID_FORMAT'
	| 'OUT_OF_WORKDAY'
	| 'END_BEFORE_START'
	| 'TOO_SHORT'
	| 'TOO_LONG'
	| 'NOT_ALIGNED'
	| 'IN_PAST'
	| 'DATE_CHANGE_DISABLED'
	| 'CONFLICT'

export interface TViolation {
	code: TRuleCode
	field: TBookingField
}


// CONST
// Minutes from midnight
export const WORK_START = 9 * 60
export const WORK_END = 18 * 60

export const MIN_DURATION = 30
export const MAX_DURATION = 120

export const MAX_TITLE_LENGTH = 100