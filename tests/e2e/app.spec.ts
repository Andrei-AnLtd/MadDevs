import { expect, test } from '@playwright/test'
import { openApp } from './helpers'


test('explains the problem when the mock API cannot start', async ({ page }) => {
	await page.addInitScript(() => {
		navigator.serviceWorker.register = () => Promise.reject(new Error('Blocked by the test'))
	})
	await openApp(page)

	await expect(page.getByRole('alert')).toContainText('Не удалось запустить приложение')
})