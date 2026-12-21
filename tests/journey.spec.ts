import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

test('Переходы из истории, скачивание двух учебных версий и возврат к началу', async ({ page }) => {
  await page.goto('./#received')
  const history = page.getByRole('button', { name: 'История заявки' })
  const modal = page.getByRole('dialog')
  for (const [index, stage] of ['matching', 'ready', 'paid', 'received'].entries()) {
    await history.click()
    await expect(modal.locator('li')).toHaveCount(index + 1)
    await modal.locator('.next-demo button').click()
    await expect(page).toHaveURL(new RegExp('#' + stage + '$'))
    if (stage === 'paid' || stage === 'ready') {
      const name = 'invoice-' + stage + '.pdf'
      const event = page.waitForEvent('download')
      await page.locator('.bill .download').click()
      const doc = await event
      expect(doc.suggestedFilename()).toBe(name)
      expect(readFileSync(await doc.path()).equals(readFileSync('public/' + name))).toBeTruthy()
    }
  }
  await expect(page.locator('.download')).toHaveCount(0)
})

test('Детали позиции, клавиатура и поиск по нескольким словам', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('textbox').fill('sinikon Ду110')
  const button = page.locator('.position-button')
  await button.focus()
  await page.keyboard.press('Enter')
  const modal = page.getByRole('dialog')
  await expect(modal).toContainText('8 × 2 038 ₽ = 16 304 ₽')
  await page.keyboard.press('Escape')
  await expect(button).toBeFocused()
  await page.getByRole('textbox').press('Escape')
  await page.locator('.position-button').last().click()
  await expect(modal).toContainText('Позиция не включена')
  await expect(modal).not.toContainText('0 ₽')
})

test('Состав двух групп отгрузки', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Сроки отгрузки' }).click()
  const groups = page.locator('details')
  await expect(groups).toHaveCount(2)
  await expect(groups.first()).toContainText('65 844 ₽')
  await groups.first().locator('summary').click()
  await expect(page.locator('.shipping-row:visible')).toHaveCount(7)
  await groups.last().locator('summary').click()
  await expect(page.locator('.shipping-row:visible')).toHaveCount(9)
})

test('Экспорт всех позиций из документов при активном фильтре', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: /Ждут подбора/ }).click()
  await page.getByRole('button', { name: 'Документы' }).click()
  await expect(page.locator('.preview')).toHaveAttribute('href', './invoice-demo.pdf')
  const event = page.waitForEvent('download')
  await page.getByText('Скачать таблицу CSV').click()
  const doc = await event
  expect(doc.suggestedFilename()).toBe('order-853933.csv')
  const rows = readFileSync(await doc.path(), 'utf8').split('\r\n')
  expect(rows).toHaveLength(11)
  expect(rows[10]).toContain('Ожидает подбора')
  expect(rows[1]).toContain('Sinikon')
})
