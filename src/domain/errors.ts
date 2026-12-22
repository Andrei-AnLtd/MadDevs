import type { TBookingField, TRuleCode } from './booking'


// TYPES
export type TServerErrorCode =
	| TRuleCode
	| 'BOOKING_LOCKED'
	| 'NOT_FOUND'
	| 'INVALID_SETTINGS'
	| 'SERVER_ERROR'

/** Body of every failed API response */
export interface TErrorBody {
	code: TServerErrorCode
	/** The form field to blame, when there is one */
	field?: TBookingField
}


// CONST
// A record instead of an array: the compiler reports a forgotten code
const SERVER_ERROR_CODES: Record<TServerErrorCode, true> = {
	INVALID_FORMAT: true,
	OUT_OF_WORKDAY: true,
	END_BEFORE_START: true,
	TOO_SHORT: true,
	TOO_LONG: true,
	NOT_ALIGNED: true,
	IN_PAST: true,
	DATE_CHANGE_DISABLED: true,
	CONFLICT: true,
	BOOKING_LOCKED: true,
	NOT_FOUND: true,
	INVALID_SETTINGS: true,
	SERVER_ERROR: true
}


export const isErrorBody = (value: unknown): value is TErrorBody =>
	typeof value === 'object'
	&& value !== null
	&& 'code' in value
	&& typeof value.code === 'string'
	&& Object.hasOwn(SERVER_ERROR_CODES, value.code)