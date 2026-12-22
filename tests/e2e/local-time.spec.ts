import { expect, test } from '@playwright/test'
import { booking, expectAccessible, getItems, openApp, STORAGE_KEY, TODAY } from './helpers'


const MEETING = booking('Ретро', TODAY, '12:00', '13:00')


test.describe('three hours ahead of the office', () => {
	test.use({ timezoneId: 'Asia/Tokyo' })

	test('shows the time of the user and keeps office time in a tooltip', async ({ page }) => {
		await openApp(page, { bookings: [MEETING] })
		const time = getItems(page).filter({ hasText: 'Ретро' }).getByText('15:00–16:00')
		const tooltip = page.getByRole('tooltip')

		await expect(page.getByText('Сейчас 13:07')).toBeVisible()
		await expect(tooltip).toHaveCount(0)

		await time.hover()
		await expect(tooltip).toHaveText('В офисе (Бишкек): 12:00–13:00')
		await expectAccessible(page)
		await page.keyboard.press('Escape')
		await expect(tooltip).toHaveCount(0)

		await time.focus()
		await expect(tooltip).toHaveText('В офисе (Бишкек): 12:00–13:00')
	})

	test('the user picks their own time, the office gets its own', async ({ page }) => {
		await openApp(page, { bookings: [] })
		const dialog = page.getByRole('dialog')
		const getStored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).bookings[0], STORAGE_KEY)

		await page.getByRole('button', { name: 'Забронировать, свободно 13:00–21:00' }).click()
		await dialog.getByLabel('Начало').selectOption({ label: '17:00' })
		await expect(dialog.getByLabel('Конец').locator('option:checked')).toHaveText('18:00')
		await dialog.getByRole('button', { name: 'Забронировать' }).click()
		await expect(getItems(page).filter({ hasText: 'Без названия' })).toContainText('17:00–18:00')
		expect(await getStored()).toMatchObject({ date: TODAY, start: '14:00', end: '15:00' })

		await page.getByRole('button', { name: 'Изменить бронь 17:00–18:00, Без названия' }).click()
		await expect(dialog.getByLabel('Начало').locator('option:checked')).toHaveText('17:00')
		await dialog.getByLabel('Начало').selectOption({ label: '18:30' })
		await dialog.getByRole('button', { name: 'Сохранить' }).click()
		await expect(dialog).toBeHidden()
		expect(await getStored()).toMatchObject({ start: '15:30', end: '16:30' })

		await page.getByRole('button', { name: 'Удалить бронь 18:30–19:30, Без названия' }).click()
		await expect(dialog).toContainText('вторник, 22 декабря, 18:30–19:30')
	})

	test('an empty date does not break the form', async ({ page }) => {
		await openApp(page, { bookings: [] })
		await page.getByRole('button', { name: /Забронировать/ }).click()
		const dialog = page.getByRole('dialog')
		await dialog.getByLabel('Дата').fill('')

		await expect(dialog.getByText('Укажите корректное значение')).toBeVisible()
		await expect(dialog.getByLabel('Начало').locator('option:checked')).toHaveText('13:00')
	})
})

test.describe('on another date than the office', () => {
	test.use({ timezoneId: 'Pacific/Auckland' })

	test('shows the date of the user next to the time', async ({ page }) => {
		// 13 hours in New Zealand against 6 in Bishkek: the office evening is already tomorrow there
		await openApp(page, { bookings: [booking('Ретро', TODAY, '17:00', '18:00')] })
		await expect(getItems(page).filter({ hasText: 'Ретро' })).toContainText(/00:00–01:00.*23 дек\./s)

		await page.getByRole('button', { name: 'Изменить бронь 23 дек., 00:00–01:00, Ретро' }).click()
		const dialog = page.getByRole('dialog')
		await expect(dialog.getByLabel('Начало').locator('option:checked')).toHaveText('00:00, 23 дек.')
		await dialog.getByRole('button', { name: 'Отмена' }).click()

		await page.getByRole('button', { name: /Удалить бронь/ }).click()
		await expect(dialog).toContainText('среда, 23 декабря, 00:00–01:00')
	})
})