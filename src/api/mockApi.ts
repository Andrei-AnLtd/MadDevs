import { request } from './httpClient'


// TYPES
/** One-time failure for checking the UI by hand */
export type TFailure = 'conflict' | 'save-error' | 'load-error'


// CONST
/** A real server has no such endpoint, so the UI for it is hidden without the mock */
export const IS_MOCK_ENABLED = import.meta.env.VITE_ENABLE_MOCKS !== 'false'


export const mockApi = {
	failNext: (type: TFailure) => request<void>('/api/__mock/next-failure', { method: 'POST', body: { type } })
}