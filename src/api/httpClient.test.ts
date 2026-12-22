import { http, HttpResponse } from 'msw/http'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { server } from '@/mocks/node'
import { ApiError, request } from './httpClient'


const answer = (response: () => Response) => server.use(http.get('*/api/test', response))
const getError = () => request('/api/test').then(() => null, (error: ApiError) => error)


beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())


describe('request', () => {
	it('returns JSON and accepts an empty answer', async () => {
		answer(() => HttpResponse.json({ ok: true }))
		expect(await request('/api/test')).toEqual({ ok: true })

		answer(() => new HttpResponse(null, { status: 204 }))
		expect(await request('/api/test')).toBeUndefined()
	})

	it('keeps the code, the status and the field of a server error', async () => {
		answer(() => HttpResponse.json({ code: 'CONFLICT', field: 'start' }, { status: 409 }))

		expect(await getError()).toMatchObject({ code: 'CONFLICT', status: 409, field: 'start' })
	})

	it.each([
		['an HTML page', () => HttpResponse.html('<p>index</p>'), 200],
		['an unknown code', () => HttpResponse.json({ code: 'TEAPOT' }, { status: 418 }), 418],
		['an empty error', () => new HttpResponse(null, { status: 502 }), 502]
	])('reports %s as UNKNOWN', async (_, response, status) => {
		answer(response)

		expect(await getError()).toMatchObject({ code: 'UNKNOWN', status })
	})

	it('reports a failed connection as NETWORK', async () => {
		answer(() => HttpResponse.error())

		expect(await getError()).toMatchObject({ code: 'NETWORK', status: null })
	})

	it('does not turn a cancelled request into an API error', async () => {
		answer(() => HttpResponse.json({}))
		const controller = new AbortController()
		controller.abort()

		await expect(request('/api/test', { signal: controller.signal })).rejects.not.toBeInstanceOf(ApiError)
	})
})