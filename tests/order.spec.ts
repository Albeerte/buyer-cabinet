import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('h1')).toHaveText('Заявка №853933')
})

test('Список, сумма, фильтр и поиск', async ({ page }) => {
  const rows = page.locator('tbody tr')
  await expect(rows).toHaveCount(10)
  await expect(page.locator('.total')).toHaveText('131 786 ₽')
  await page.getByRole('button', { name: /Ждут подбора/ }).click()
  await expect(rows).toHaveCount(1)
  await expect(rows).toContainText('Тройник DN160/110 45°')
  await expect(rows.locator('.sum')).toContainText('—')
  await page.getByRole('textbox').fill('Sinikon')
  await page.getByText('Сбросить фильтры').click()
  await page.getByRole('textbox').fill('demo-008')
  await expect(rows).toHaveCount(1)
  await expect(rows).toContainText('5–7 раб. дней')
})

test('Сохранение исходного PDF и реквизиты', async ({ page }) => {
  const event = page.waitForEvent('download')
  await page.locator('.bill .download').click()
  const download = await event
  expect(download.suggestedFilename()).toBe('invoice-demo.pdf')
  expect(
    readFileSync(await download.path()).equals(readFileSync('public/invoice-demo.pdf')),
  ).toBeTruthy()
  await page.getByRole('button', { name: 'Реквизиты плательщика' }).click()
  await expect(page.getByRole('dialog')).toContainText('buyer@example.com')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Документы' }).click()
  await expect(page.getByRole('dialog')).toContainText('DEMO-853933')
})

test('Сценарии разделяют обработку и оплату', async ({ page }) => {
  async function switchTo(name: string) {
    await page.locator('.demo-button').click()
    await page.getByRole('button', { name, exact: true }).click()
  }
  await switchTo('Заявка принята')
  await expect(page.locator('.download')).toHaveCount(0)
  await expect(page.locator('.waiting')).toHaveCount(10)
  await switchTo('Предложение готово')
  await expect(page.locator('.bill')).toContainText('Не оплачен')
  await expect(page.locator('.unavailable')).toHaveCount(1)
  await switchTo('Счёт оплачен')
  await expect(page.locator('.bill')).toContainText('Оплачен')
  await expect(page.locator('.steps .done')).toHaveCount(3)
  await expect(page).toHaveURL(/#paid$/)
  await page.reload()
  await expect(page.locator('.bill .badge')).toHaveText('Оплачен')
  await page.goBack()
  await expect(page.locator('.bill .badge')).toHaveText('Не оплачен')
  await page.goto('./')
  await expect(page.locator('.steps .active')).toHaveText('2Подбор товаров')
})

test('Содержимое помещается по ширине', async ({ page }) => {
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 360, 390, 540, 600, 756, 850, 851, 981, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    expect(
      await page.evaluate(() => {
        const elements = document.querySelectorAll('html, .panel, .tools, .filters, tr, .steps')
        return Array.from(elements)
          .filter((el) => el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0)
          .map((el) => el.className || el.tagName)
      }),
      String(width),
    ).toEqual([])
  }
})
