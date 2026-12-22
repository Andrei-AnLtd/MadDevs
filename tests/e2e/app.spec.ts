import { expect, test } from '@playwright/test'


test('opens the page with a working mock API', async ({ page }) => {
	await page.goto('/')
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бронирование переговорной')

	const response = await page.evaluate(async () => {
		const result = await fetch('/api/bookings?date=2020-01-01')
		return { status: result.status, body: await result.json() }
	})
	expect(response).toEqual({ status: 200, body: [] })
})


test('explains the problem when the mock API cannot start', async ({ page }) => {
	await page.addInitScript(() => {
		navigator.serviceWorker.register = () => Promise.reject(new Error('Blocked by the test'))
	})
	await page.goto('/')

	await expect(page.getByRole('alert')).toContainText('Не удалось запустить приложение')
})