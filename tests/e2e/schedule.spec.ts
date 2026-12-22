import { expect, test } from '@playwright/test'
import { booking, failNext, getItems, openApp, TODAY, TOMORROW } from './helpers'


test('shows demo bookings around a fixed office time', async ({ page }) => {
	await openApp(page)

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бронирование переговорной')
	await expect(page.getByText('В офисе 10:07, Бишкек')).toContainText('у вас 13:07')
	await expect(page.getByRole('heading', { level: 2 })).toHaveText('вторник, 22 декабря')

	await expect(page.getByText('Жирным показано время офиса (Бишкек)')).toBeVisible()

	// The demo dates come from the mock server, so it lives by the same fixed clock
	await expect(getItems(page)).toHaveText([
		/09:00–09:30.*Планёрка.*Завершена/s,
		/09:30–10:00.*Прошло/s,
		/10:00–11:00.*Свободно/s,
		/11:00–12:30.*у вас 14:00–15:30.*Демо для заказчика.*Предстоит/s,
		/12:30–16:00.*Свободно/s,
		/16:00–17:00.*Собеседование.*Предстоит/s,
		/17:00–18:00.*Свободно/s
	])
})

test('switches dates and shows an empty and a past day', async ({ page }) => {
	await openApp(page, { bookings: [booking('Вчерашняя', '2026-12-21', '10:00', '11:00')] })
	await expect(page.getByText('На этот день броней нет')).toBeVisible()
	await expect(page.getByRole('button', { name: 'Сегодня' })).toBeDisabled()

	await page.getByRole('button', { name: 'Предыдущий день' }).click()
	await expect(getItems(page)).toHaveText([/Прошло/, /Вчерашняя.*Завершена/s, /Прошло/])

	await page.getByLabel('Дата').fill('2027-01-15')
	await expect(page.getByRole('heading', { level: 2 })).toHaveText('пятница, 15 января')

	await page.getByRole('button', { name: 'Сегодня' }).click()
	await expect(page.getByLabel('Дата')).toHaveValue(TODAY)
})

test('recovers after a failed load', async ({ page }) => {
	await openApp(page, { bookings: [booking('Планёрка', TOMORROW, '10:00', '11:00')] })
	await expect(getItems(page)).toHaveCount(2)
	await failNext(page, 'load-error')

	await page.getByRole('button', { name: 'Следующий день' }).click()
	await expect(page.getByRole('alert')).toContainText('Ошибка на сервере')
	await expect(getItems(page)).toHaveCount(0)

	await page.getByRole('button', { name: 'Повторить' }).click()
	await expect(getItems(page)).toHaveCount(3)
	await expect(page.getByRole('alert')).toBeHidden()
})

test('does not follow unfinished dates', async ({ page }) => {
	await openApp(page, { bookings: [] })
	const input = page.getByLabel('Дата')
	const title = page.getByRole('heading', { level: 2 })

	await input.fill('0202-12-23')
	await expect(title).toHaveText('вторник, 22 декабря')

	// The field shows the same day as the schedule once the user leaves it
	await input.focus()
	await page.keyboard.press('Backspace')
	await expect(input).toHaveValue('')
	await page.keyboard.press('Shift+Tab')
	await page.keyboard.press('Shift+Tab')
	await expect(input).toHaveValue(TODAY)
})

test.describe('in the office time zone', () => {
	test.use({ timezoneId: 'Asia/Bishkek' })

	test('shows a single time', async ({ page }) => {
		await openApp(page)
		await expect(getItems(page)).toHaveCount(7)

		await expect(page.getByText('у вас')).toHaveCount(0)
		await expect(page.getByText('Жирным показано время офиса')).toHaveCount(0)
	})
})