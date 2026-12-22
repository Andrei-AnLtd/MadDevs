import { expect, test } from '@playwright/test'
import { booking, failNext, getItems, openApp, TODAY, TOMORROW } from './helpers'


test('creates a booking from a free gap', async ({ page }) => {
	await openApp(page, { bookings: [booking('Планёрка', TODAY, '12:00', '13:00')] })
	await page.getByRole('button', { name: 'Забронировать, свободно 13:00–18:00' }).click()

	const dialog = page.getByRole('dialog', { name: 'Новая бронь' })
	await expect(dialog.getByLabel('Начало')).toHaveValue('13:00')
	await expect(dialog.getByLabel('Конец')).toHaveValue('14:00')
	// The user has the same time zone
	await expect(dialog.getByText('По часовому поясу офиса')).toHaveCount(0)

	await dialog.getByLabel('Начало').selectOption('15:00')
	await dialog.getByLabel('Название').fill('Ретро')
	await dialog.getByRole('button', { name: 'Забронировать' }).click()

	await expect(dialog).toBeHidden()
	await expect(getItems(page).filter({ hasText: 'Ретро' })).toContainText('15:00–16:00')

	await page.reload()
	await expect(getItems(page).filter({ hasText: 'Ретро' })).toBeVisible()
})

test('keeps the form after 409 and saves another time', async ({ page }) => {
	await openApp(page, { bookings: [] })
	await page.getByRole('button', { name: 'Следующий день' }).click()
	await failNext(page, 'conflict')
	await page.getByRole('button', { name: /Забронировать/ }).click()

	const dialog = page.getByRole('dialog')
	await dialog.getByLabel('Название').fill('Ретро')
	await dialog.getByRole('button', { name: 'Забронировать' }).click()

	await expect(dialog.getByRole('alert')).toContainText('Это время только что заняли')
	await expect(getItems(page).filter({ hasText: 'Чужая бронь' })).toContainText('09:00–10:00')
	await expect(dialog.getByLabel('Название')).toHaveValue('Ретро')
	await expect(dialog.getByLabel('Начало')).toHaveValue('09:00')
	await expect(dialog.getByText('Это время уже занято')).toBeVisible()

	await dialog.getByLabel('Начало').selectOption('10:00')
	await expect(dialog.getByRole('alert')).toBeHidden()
	await dialog.getByRole('button', { name: 'Забронировать' }).click()

	await expect(dialog).toBeHidden()
	await expect(getItems(page).filter({ hasText: 'Ретро' })).toContainText('10:00–11:00')
})

test('two tabs cannot take the same time', async ({ page, context }) => {
	await openApp(page, { bookings: [] })
	const other = await context.newPage()
	await openApp(other)

	for (const tab of [page, other]) {
		await tab.getByRole('button', { name: 'Следующий день' }).click()
		await tab.getByRole('button', { name: /Забронировать/ }).click()
	}

	await page.getByRole('dialog').getByRole('button', { name: 'Забронировать' }).click()
	await expect(page.getByRole('dialog')).toBeHidden()

	await other.getByRole('dialog').getByRole('button', { name: 'Забронировать' }).click()
	await expect(other.getByRole('alert')).toContainText('Это время только что заняли')
})

test('warns that a booking for the current slot starts at once', async ({ page }) => {
	await openApp(page, { bookings: [] })
	await page.getByRole('button', { name: /Забронировать/ }).click()

	const dialog = page.getByRole('dialog')
	const warning = dialog.getByText('Бронь начнётся сразу')
	await expect(dialog.getByLabel('Начало')).toHaveValue('10:00')
	await expect(dialog.getByRole('option', { name: '09:45 — прошло' })).toBeDisabled()
	await expect(warning).toBeVisible()

	await dialog.getByLabel('Начало').selectOption('10:15')
	await expect(warning).toBeHidden()

	await dialog.getByLabel('Начало').selectOption('10:00')
	await dialog.getByRole('button', { name: 'Забронировать' }).click()
	await expect(getItems(page).filter({ hasText: 'Без названия' })).toContainText('Идёт')
	await expect(page.getByRole('button', { name: /(Изменить|Удалить) бронь/ })).toHaveCount(0)
})

test('opens the date of the new booking', async ({ page }) => {
	await openApp(page, { bookings: [] })
	await page.getByRole('button', { name: /Забронировать/ }).click()

	const dialog = page.getByRole('dialog')
	await dialog.getByLabel('Дата').fill(TOMORROW)
	await dialog.getByRole('button', { name: 'Забронировать' }).click()

	await expect(page.getByRole('heading', { level: 2, name: 'среда, 23 декабря' })).toBeVisible()
	await expect(getItems(page).filter({ hasText: 'Без названия' })).toContainText('10:00–11:00')
})

test('does not offer to book in the past', async ({ page }) => {
	await openApp(page, { bookings: [] })
	await page.getByRole('button', { name: 'Предыдущий день' }).click()

	await expect(getItems(page)).toHaveText([/Прошло/])
	await expect(page.getByRole('button', { name: /Забронировать/ })).toHaveCount(0)
})