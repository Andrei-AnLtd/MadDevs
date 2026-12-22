import { http, HttpResponse } from 'msw/http'
import { delay } from 'msw/utils/delay'
import type { TErrorBody } from '@/domain/errors'
import {
	createBooking,
	deleteBooking,
	getBookings,
	getSettings,
	ServiceError,
	setNextFailure,
	updateBooking,
	updateSettings
} from './bookingsService'


const readBody = (request: Request): Promise<unknown> => request.json().catch(() => null)

const toErrorResponse = (error: unknown) => {
	if (error instanceof ServiceError) {
		return HttpResponse.json<TErrorBody>({ code: error.code, field: error.field }, { status: error.status })
	}

	console.error(error)
	return HttpResponse.json<TErrorBody>({ code: 'SERVER_ERROR' }, { status: 500 })
}


export const createHandlers = ({ delayMs }: { delayMs: number }) => {
	/** Adds the network delay and turns service errors into responses */
	const respond = async (action: () => Response | Promise<Response>): Promise<Response> => {
		if (delayMs) await delay(delayMs)

		try {
			return await action()
		} catch (error) {
			return toErrorResponse(error)
		}
	}


	return [
		http.get('*/api/bookings', ({ request }) => respond(() =>
			HttpResponse.json(getBookings(new URL(request.url).searchParams.get('date')))
		)),

		http.post('*/api/bookings', ({ request }) => respond(async () =>
			HttpResponse.json(createBooking(await readBody(request)), { status: 201 })
		)),

		http.patch<{ id: string }>('*/api/bookings/:id', ({ request, params }) => respond(async () =>
			HttpResponse.json(updateBooking(params.id, await readBody(request)))
		)),

		http.delete<{ id: string }>('*/api/bookings/:id', ({ params }) => respond(() => {
			deleteBooking(params.id)
			return new HttpResponse(null, { status: 204 })
		})),

		http.get('*/api/settings', () => respond(() => HttpResponse.json(getSettings()))),

		http.patch('*/api/settings', ({ request }) => respond(async () =>
			HttpResponse.json(updateSettings(await readBody(request)))
		)),

		// Exists only in the mock: a real server has nothing like this
		http.post('*/api/__mock/next-failure', ({ request }) => respond(async () => {
			setNextFailure(await readBody(request))
			return new HttpResponse(null, { status: 204 })
		}))
	]
}