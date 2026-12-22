import type { TBookingField } from '@/domain/booking'
import { isErrorBody, type TServerErrorCode } from '@/domain/errors'


// TYPES
/** NETWORK: no response at all. UNKNOWN: a response this app cannot read */
export type TApiErrorCode = TServerErrorCode | 'NETWORK' | 'UNKNOWN'

interface TRequestOptions {
	method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
	query?: Record<string, string>
	body?: unknown
	signal?: AbortSignal
}


export class ApiError extends Error {
	constructor(
		readonly code: TApiErrorCode,
		readonly status: number | null = null,
		readonly field?: TBookingField
	) {
		super(code)
		this.name = 'ApiError'
	}
}


const getUrl = (path: string, query?: Record<string, string>): URL => {
	const url = new URL(path, import.meta.env.VITE_API_URL || window.location.origin)
	for (const [key, value] of Object.entries(query ?? {})) url.searchParams.set(key, value)

	return url
}

/** Throws only ApiError, except for a request cancelled through `signal`: it throws AbortError */
export const request = async <T>(path: string, options: TRequestOptions = {}): Promise<T> => {
	const { method = 'GET', query, body, signal } = options

	try {
		const response = await fetch(getUrl(path, query), {
			method,
			signal,
			headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
			body: body === undefined ? undefined : JSON.stringify(body)
		})
		const text = await response.text()

		if (response.ok && !text) return undefined as T

		const data = parseJson(text, response.status)
		if (response.ok) return data as T

		throw isErrorBody(data)
			? new ApiError(data.code, response.status, data.field)
			: new ApiError('UNKNOWN', response.status)
	} catch (error) {
		if (error instanceof ApiError || signal?.aborted) throw error

		throw new ApiError('NETWORK')
	}
}

// An HTML page instead of JSON is what a static host answers when the mock API is not running
const parseJson = (text: string, status: number): unknown => {
	try {
		return JSON.parse(text)
	} catch {
		throw new ApiError('UNKNOWN', status)
	}
}

export const toApiError = (error: unknown): ApiError => error instanceof ApiError ? error : new ApiError('UNKNOWN')