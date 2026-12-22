import type { TBooking, TBookingInput } from '@/domain/booking'
import { request } from './httpClient'


// CONST
const PATH = '/api/bookings'


const getPath = (id: string) => `${PATH}/${encodeURIComponent(id)}`

export const bookingsApi = {
	getList: (date: string, signal?: AbortSignal) => request<TBooking[]>(PATH, { query: { date }, signal }),
	create: (body: TBookingInput) => request<TBooking>(PATH, { method: 'POST', body }),
	update: (id: string, body: TBookingInput) => request<TBooking>(getPath(id), { method: 'PATCH', body }),
	remove: (id: string) => request<void>(getPath(id), { method: 'DELETE' })
}