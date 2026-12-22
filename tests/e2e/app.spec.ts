import { expect, test } from '@playwright/test'


test('opens the page', async ({ page }) => {
	await page.goto('/')

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бронирование переговорной')
})