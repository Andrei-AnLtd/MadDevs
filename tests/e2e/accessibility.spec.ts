import { expect, test, type Locator, type Page } from '@playwright/test'
import { booking, expectAccessible, failNext, getItems, openApp, STORAGE_KEY, TODAY } from './helpers'


// CONST
const MEETING = booking('Ретро', TODAY, '12:00', '13:00')
const LONG = booking('long', TODAY, '15:00', '16:00', 'Оченьдлинноеназваниебезпробелов'.repeat(3))


/** Tab until the wanted element: nothing on the way may trap or lose the focus */
const tabTo = async (page: Page, target: Locator) => {
	for (let i = 0; i < 25; i++) {
		if (await target.evaluate(element => element === document.activeElement)) return
		await page.keyboard.press('Tab')
	}
	await expect(target).toBeFocused()
}


test('screens have no accessibility problems', async ({ page }) => {
	await openApp(page, { bookings: [
		booking('Прошла', TODAY, '09:00', '10:00'),
		booking('Сейчас', TODAY, '10:00', '11:00'),
		MEETING,
		LONG
	] })
	await expect(getItems(page).filter({ hasText: 'Прошла' })).toBeVisible()
	await expectAccessible(page)

	await failNext(page, 'load-error')
	await page.getByRole('button', { name: 'Следующий день' }).click()
	await expect(page.getByRole('alert')).toBeVisible()
	await expectAccessible(page)
})

test('dialogs have no accessibility problems', async ({ page }) => {
	await openApp(page, { bookings: [MEETING, LONG] })
	const dialog = page.getByRole('dialog')

	await page.getByRole('button', { name: /Забронировать/ }).first().click()
	await expect(dialog.getByText('Бронь начнётся сразу')).toBeVisible()
	await expectAccessible(page)

	await failNext(page, 'conflict')
	await dialog.getByRole('button', { name: 'Забронировать' }).click()
	await expect(dialog.getByRole('alert')).toBeVisible()
	await expect(dialog.getByText('Это время уже занято')).toBeVisible()
	await expectAccessible(page)
	await page.keyboard.press('Escape')

	await page.getByRole('button', { name: /Удалить бронь 15:00/ }).click()
	await expectAccessible(page)
	await page.keyboard.press('Escape')

	await page.getByRole('button', { name: 'Настройки' }).click()
	await dialog.getByRole('button', { name: /Конфликт/ }).click()
	await expect(dialog.getByRole('status')).toBeVisible()
	await expectAccessible(page)
})

test('the whole life of a booking is possible with the keyboard only', async ({ page }) => {
	await openApp(page, { bookings: [] })
	const dialog = page.getByRole('dialog')
	await expect(page.getByText('На этот день броней нет')).toBeVisible()

	await tabTo(page, page.getByRole('button', { name: /Забронировать/ }))
	await page.keyboard.press('Enter')
	await expect(dialog.getByLabel('Дата')).toBeFocused()
	await dialog.getByLabel('Название').focus()
	await page.keyboard.type('Ретро')
	await dialog.getByLabel('Начало').focus()
	await page.keyboard.press('ArrowDown')
	await expect(dialog.getByLabel('Начало')).toHaveValue('10:15')
	await tabTo(page, dialog.getByRole('button', { name: 'Забронировать' }))
	await page.keyboard.press('Enter')
	await expect(dialog).toBeHidden()

	await tabTo(page, page.getByRole('button', { name: /Изменить бронь/ }))
	await page.keyboard.press('Space')
	await dialog.getByLabel('Название').press('Enter')
	await expect(dialog).toBeHidden()
	await expect(page.getByRole('button', { name: /Изменить бронь/ })).toBeFocused()

	await tabTo(page, page.getByRole('button', { name: /Удалить бронь/ }))
	await page.keyboard.press('Enter')
	await expect(dialog.getByRole('button', { name: 'Отмена' })).toBeFocused()
	await tabTo(page, dialog.getByRole('button', { name: 'Удалить' }))
	await page.keyboard.press('Enter')
	await expect(page.getByText('На этот день броней нет')).toBeVisible()
	await expect(page.getByRole('region', { name: 'Расписание' })).toBeFocused()
})

test('the focus stays where it was when a button becomes unavailable', async ({ page }) => {
	await openApp(page, { bookings: [MEETING] })
	const today = page.getByRole('button', { name: 'Сегодня' })
	await page.getByRole('button', { name: 'Следующий день' }).click()
	await today.focus()
	await page.keyboard.press('Enter')
	await expect(today).toBeDisabled()
	await expect(today).toBeFocused()

	// A failure without a field to blame
	await failNext(page, 'save-error')
	await page.getByRole('button', { name: /Забронировать/ }).first().click()
	const dialog = page.getByRole('dialog')
	const submit = dialog.getByRole('button', { name: 'Забронировать' })
	await submit.focus()
	await page.keyboard.press('Enter')
	await expect(dialog.getByRole('alert')).toBeVisible()
	await expect(submit).toBeFocused()
	await page.keyboard.press('Escape')

	// Deleting makes no sense anymore, so its button goes away
	await page.getByRole('button', { name: /Удалить бронь/ }).click()
	await page.evaluate(key => {
		localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), bookings: [] }))
	}, STORAGE_KEY)
	await dialog.getByRole('button', { name: 'Удалить' }).focus()
	await page.keyboard.press('Enter')
	await expect(dialog.getByRole('alert')).toHaveText('Эту бронь уже удалили')
	await expect(dialog.getByRole('button', { name: 'Закрыть' })).toBeFocused()
})

test('a dialog cannot be closed while it is saving', async ({ page }) => {
	await openApp(page, { bookings: [] })
	await page.getByRole('button', { name: 'Следующий день' }).click()
	await page.getByRole('button', { name: /Забронировать/ }).click()
	const dialog = page.getByRole('dialog')
	await failNext(page, 'save-error')
	// The answer waits for the test, so a slow computer cannot change the order
	await page.evaluate(() => {
		const { fetch } = window
		const answer = new Promise(resolve => window.addEventListener('test:answer', resolve, { once: true }))
		window.fetch = async (...args) => {
			const response = await fetch(...args)
			await answer

			return response
		}
	})
	await dialog.getByRole('button', { name: 'Забронировать' }).click()
	// The browser ignores `preventDefault` of the second Esc in a row
	await page.keyboard.press('Escape')
	await page.keyboard.press('Escape')
	await page.keyboard.press('Escape')
	await page.mouse.click(4, 4)
	await expect(dialog).toBeVisible()

	await page.evaluate(() => window.dispatchEvent(new Event('test:answer')))
	await expect(dialog.getByRole('alert')).toContainText('Ошибка на сервере')
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	await expect(page.getByRole('heading', { level: 2 })).toHaveText('среда, 23 декабря')
})

test('a click outside closes a dialog', async ({ page }) => {
	await openApp(page, { bookings: [MEETING] })
	const dialog = page.getByRole('dialog')
	const settings = page.getByRole('button', { name: 'Настройки' })
	const buttons = [settings, page.getByRole('button', { name: /Забронировать/ }).first(), page.getByRole('button', { name: /Удалить бронь/ })]

	for (const button of buttons) {
		await button.click()
		// The very edge of the dialog is still inside
		await dialog.click({ position: { x: 20, y: 4 } })
		await expect(dialog).toBeVisible()
		await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')

		// VueUse skips a click that comes before the timers of the previous one; a person is never that fast
		await page.evaluate(() => new Promise(resolve => setTimeout(resolve)))
		await page.mouse.click(4, 4)
		await expect(dialog).toBeHidden()
		await expect(button).toBeFocused()
		await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden')
	}
})

test('selecting text with a mouse past the edge does not close a dialog', async ({ page }) => {
	await openApp(page, { bookings: [] })
	await page.getByRole('button', { name: /Забронировать/ }).click()
	const dialog = page.getByRole('dialog')
	const title = dialog.getByLabel('Название')
	await title.fill('Ретро')

	await title.hover()
	await page.mouse.down()
	await page.mouse.move(4, 4)
	await page.mouse.up()
	await expect(dialog).toBeVisible()
	await expect(title).toHaveValue('Ретро')
})