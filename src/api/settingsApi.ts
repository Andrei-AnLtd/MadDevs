import type { TSettings } from '@/domain/settings'
import { request } from './httpClient'


// CONST
const PATH = '/api/settings'


export const settingsApi = {
	get: () => request<TSettings>(PATH),
	update: (body: Partial<TSettings>) => request<TSettings>(PATH, { method: 'PATCH', body })
}