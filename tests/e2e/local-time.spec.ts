import { expect, test } from '@playwright/test'
import { booking, expectAccessible, getItems, openApp, STORAGE_KEY, TODAY } from './helpers'


const MEETING = booking('Ретро', TODAY, '12:00', '13:00')


test.describe('three hours ahead of the office', () => {
	test.use({ timezoneId: 'Asia/Tokyo' })

	test('shows office time and keeps the time of the user in a tooltip', async ({ page }) => {
		await openApp(page, { bookings: [MEETING] })
		const time = getItems(page).filter({ hasText: 'Ретро' }).getByText('12:00–13:00')
		const tooltip = page.getByRole('tooltip')

		await expect(time).toBeVisible()
		await expect(tooltip).toHaveCount(0)

		await time.hover()
		await expect(tooltip).toHaveText('У вас: 15:00–16:00')
		await expectAccessible(page)
		await page.keyboard.press('Escape')
		await expect(tooltip).toHaveCount(0)

		await time.focus()
		await expect(tooltip).toHaveText('У вас: 15:00–16:00')

		await page.getByText('В офисе 10:07, Бишкек').hover()
		await expect(tooltip.filter({ hasText: '13:07' })).toHaveText('У вас: 13:07')
	})

	test('dialogs use office time and say so', async ({ page }) => {
		await openApp(page, { bookings: [MEETING] })
		const dialog = page.getByRole('dialog')

		await page.getByRole('button', { name: 'Изменить бронь 12:00–13:00, Ретро' }).click()
		await expect(dialog.getByLabel('Начало').locator('option:checked')).toHaveText('12:00')
		await expect(dialog.getByText('По часовому поясу офиса (Бишкек)')).toBeVisible()
		await expectAccessible(page)
		await dialog.getByLabel('Дата').fill('')
		await expect(dialog.getByText('По часовому поясу офиса (Бишкек)')).toBeVisible()
		await dialog.getByLabel('Дата').fill(TODAY)
		await dialog.getByLabel('Начало').selectOption({ label: '14:30' })
		await dialog.getByRole('button', { name: 'Сохранить' }).click()
		await expect(dialog).toBeHidden()

		const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).bookings[0], STORAGE_KEY)
		expect(stored).toMatchObject({ date: TODAY, start: '14:30', end: '15:30' })

		await page.getByRole('button', { name: 'Удалить бронь 14:30–15:30, Ретро' }).click()
		await expect(dialog).toContainText('вторник, 22 декабря, 14:30–15:30')
	})
})

test.describe('on another date than the office', () => {
	test.use({ timezoneId: 'Pacific/Auckland' })

	test('the tooltip has the date of the user', async ({ page }) => {
		await openApp(page, { bookings: [booking('Ретро', TODAY, '17:00', '18:00')] })
		await getItems(page).filter({ hasText: 'Ретро' }).getByText('17:00–18:00').hover()

		await expect(page.getByRole('tooltip')).toHaveText('У вас: 23 дек., 00:00–01:00')
	})
})