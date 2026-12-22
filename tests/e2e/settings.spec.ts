import { expect, test, type Page } from '@playwright/test'
import { booking, getItems, openApp, TODAY } from './helpers'


const openSettings = async (page: Page) => {
	await page.getByRole('button', { name: 'Настройки' }).click()
	return page.getByRole('dialog', { name: 'Настройки офиса' })
}


test('applies a new step and keeps old bookings editable', async ({ page }) => {
	await openApp(page, { bookings: [booking('Ретро', TODAY, '12:15', '13:15')] })
	const settings = await openSettings(page)
	await settings.getByLabel('Шаг времени').selectOption('60 минут')
	await settings.getByRole('button', { name: 'Сохранить' }).click()
	await expect(settings).toBeHidden()

	const dialog = page.getByRole('dialog')
	await page.getByRole('button', { name: 'Забронировать, свободно 13:15–18:00' }).click()
	await expect(dialog.getByLabel('Начало')).toHaveValue('14:00')
	await expect(dialog.getByRole('option', { name: '14:15' })).toHaveCount(0)
	await dialog.getByRole('button', { name: 'Отмена' }).click()

	await page.getByRole('button', { name: /Изменить бронь/ }).click()
	await expect(dialog.getByLabel('Начало')).toHaveValue('12:15')
	await dialog.getByLabel('Название').fill('Ретро команды')
	await dialog.getByRole('button', { name: 'Сохранить' }).click()
	await expect(getItems(page).filter({ hasText: 'Ретро команды' })).toContainText('12:15–13:15')
})

test('moves "today" to another office time zone and shows the time of the user', async ({ page }) => {
	await openApp(page, { bookings: [booking('Ретро', '2026-12-21', '14:00', '15:00')] })
	const settings = await openSettings(page)
	await settings.getByLabel('Часовой пояс офиса').selectOption('Нью-Йорк (UTC-5)')
	await settings.getByRole('button', { name: 'Сохранить' }).click()

	// 10:07 in Bishkek is 23:07 of the previous day in New York
	await expect(page.getByText('Сейчас 10:07, 22 дек.')).toBeVisible()
	await expect(page.getByRole('heading', { level: 2 })).toHaveText('понедельник, 21 декабря')
	await expect(getItems(page).filter({ hasText: 'Ретро' })).toContainText(/01:00–02:00.*22 дек\..*Завершена/s)

	await page.reload()
	await page.getByText('Сейчас 10:07, 22 дек.').hover()
	await expect(page.getByRole('tooltip')).toHaveText('В офисе (Нью-Йорк): 21 дек., 23:07')
})

test('locks the date of a booking when moving is not allowed', async ({ page }) => {
	await openApp(page, { bookings: [booking('Ретро', TODAY, '12:00', '13:00')] })
	const settings = await openSettings(page)
	await settings.getByLabel('Разрешить перенос брони на другую дату').uncheck()
	await settings.getByRole('button', { name: 'Сохранить' }).click()

	const dialog = page.getByRole('dialog')
	await page.getByRole('button', { name: /Изменить бронь/ }).click()
	await expect(dialog.getByLabel('Дата')).toBeDisabled()
	await expect(dialog.getByText('Перенос на другую дату отключён в настройках')).toBeVisible()
	await dialog.getByRole('button', { name: 'Отмена' }).click()

	await page.getByRole('button', { name: /Забронировать/ }).first().click()
	await expect(dialog.getByLabel('Дата')).toBeEnabled()
})

test('simulates a failed save once', async ({ page }) => {
	await openApp(page, { bookings: [booking('Ретро', TODAY, '12:00', '13:00')] })
	const settings = await openSettings(page)
	await settings.getByRole('button', { name: 'Ошибка при сохранении (500)' }).click()
	await expect(settings.getByRole('status')).toContainText('Включено')
	await settings.getByRole('button', { name: 'Отмена' }).click()

	const dialog = page.getByRole('dialog')
	await page.getByRole('button', { name: /Удалить бронь/ }).click()
	await dialog.getByRole('button', { name: 'Удалить' }).click()
	await expect(dialog.getByRole('alert')).toContainText('Ошибка на сервере')

	await dialog.getByRole('button', { name: 'Удалить' }).click()
	await expect(page.getByText('На этот день броней нет')).toBeVisible()
})