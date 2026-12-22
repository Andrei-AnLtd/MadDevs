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