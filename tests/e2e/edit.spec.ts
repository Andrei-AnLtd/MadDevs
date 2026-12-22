import { expect, test } from '@playwright/test'
import { booking, getItems, openApp, STORAGE_KEY, TODAY, TOMORROW } from './helpers'


const MEETING = booking('Ретро', TODAY, '12:00', '13:00')


test('moves a booking to another time and date', async ({ page }) => {
	await openApp(page, { bookings: [MEETING] })
	await page.getByRole('button', { name: 'Изменить бронь 12:00–13:00, Ретро' }).click()

	const dialog = page.getByRole('dialog', { name: 'Изменение брони' })
	await expect(dialog.getByLabel('Название')).toHaveValue('Ретро')
	// Its own time is not taken
	await dialog.getByLabel('Начало').selectOption('12:30')
	await dialog.getByLabel('Дата').fill(TOMORROW)
	await dialog.getByRole('button', { name: 'Сохранить' }).click()

	await expect(dialog).toBeHidden()
	await expect(page.getByRole('heading', { level: 2, name: 'среда, 23 декабря' })).toBeVisible()
	await expect(getItems(page).filter({ hasText: 'Ретро' })).toContainText('12:30–13:30')
})

test('deletes a booking after a confirmation and keeps the focus in the schedule', async ({ page }) => {
	await openApp(page, { bookings: [MEETING] })
	const deleteButton = page.getByRole('button', { name: 'Удалить бронь 12:00–13:00, Ретро' })
	const dialog = page.getByRole('dialog', { name: 'Удалить бронь?' })

	await deleteButton.click()
	await expect(dialog).toContainText('вторник, 22 декабря, 12:00–13:00')
	await dialog.getByRole('button', { name: 'Отмена' }).click()
	await expect(dialog).toBeHidden()
	await expect(deleteButton).toBeFocused()

	await deleteButton.click()
	await dialog.getByRole('button', { name: 'Удалить' }).click()
	await expect(page.getByText('На этот день броней нет')).toBeVisible()
	await expect(page.getByRole('region', { name: 'Расписание' })).toBeFocused()
})

test('has no actions for started and finished bookings', async ({ page }) => {
	await openApp(page, { bookings: [
		booking('Прошла', TODAY, '09:00', '10:00'),
		booking('Сейчас', TODAY, '10:00', '11:00'),
		MEETING
	] })

	await expect(getItems(page).filter({ hasText: 'Прошла' })).toContainText('Завершена')
	await expect(getItems(page).filter({ hasText: 'Сейчас' })).toContainText('Идёт')
	await expect(page.getByRole('button', { name: /Изменить бронь/ })).toHaveCount(1)
	await expect(page.getByRole('button', { name: /Удалить бронь/ })).toHaveCount(1)
})

test('explains that the booking is already deleted', async ({ page }) => {
	await openApp(page, { bookings: [MEETING] })
	const eraseElsewhere = () => page.evaluate(key => {
		const database = JSON.parse(localStorage.getItem(key)!)
		localStorage.setItem(key, JSON.stringify({ ...database, bookings: [] }))
	}, STORAGE_KEY)

	await page.getByRole('button', { name: /Изменить бронь/ }).click()
	await eraseElsewhere()
	const dialog = page.getByRole('dialog')
	await dialog.getByLabel('Название').fill('Новое название')
	await dialog.getByRole('button', { name: 'Сохранить' }).click()

	await expect(dialog.getByRole('alert')).toHaveText('Эту бронь уже удалили')
	await expect(dialog.getByLabel('Название')).toHaveValue('Новое название')
	await expect(dialog.getByRole('button', { name: 'Сохранить' })).toBeDisabled()

	// The list behind the dialog is refreshed, so the button that opened the dialog is gone
	await expect(page.getByText('На этот день броней нет')).toBeVisible()
	await dialog.getByRole('button', { name: 'Отмена' }).click()
	await expect(page.getByRole('main')).toBeFocused()
})