import { expect, test, type Page } from '@playwright/test'

import { useFakeApi, usesRealApi } from './fakeApi'

test.beforeEach(({ page }) => useFakeApi(page))

async function startGame(page: Page) {
  await page.goto('/')
  await page.getByRole('link', { name: /Yazılım/ }).click()
  await expectQuestion(page, 1)
}

async function expectQuestion(page: Page, number: number) {
  await expect(page.getByText(`${number}/20`)).toBeVisible({ timeout: 10_000 })
  await expect(option(page, 0)).toBeEnabled()
}

const option = (page: Page, index: number) => page.locator('.option').nth(index)

test('kategori seçiminden scoreboarda tam tur', async ({ page }) => {
  test.setTimeout(90_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await startGame(page)
  for (let number = 1; number <= 20; number++) {
    await expectQuestion(page, number)
    await option(page, 0).click()
  }

  await expect(page.getByText('Ortalama süre')).toBeVisible({ timeout: 10_000 })
  const name = page.getByLabel(/hangi isimle/)
  await expect(name).toBeFocused()
  await name.fill('E')
  await name.press('Enter')
  await expect(page.getByText('İsim 2-20 karakter olmalı.')).toBeVisible()

  await name.fill('Çağrı')
  await name.press('Enter')
  await expect(page).toHaveURL(/\/leaderboard\/software$/)
  await expect(page.locator('.row.mine')).toContainText('Çağrı')
  expect(errors).toEqual([])
})

test('yenileme aynı sorudan, kalan süreyle devam eder', async ({ page }) => {
  await startGame(page)
  await option(page, 0).click()
  await expectQuestion(page, 2)
  await page.waitForTimeout(2000)
  await page.reload()
  await expectQuestion(page, 2)
  expect(Number(await page.locator('.seconds').textContent())).toBeLessThanOrEqual(3)
})

test('süre dolunca sıradaki soruya geçer', async ({ page }) => {
  await startGame(page)
  await expect(page.locator('.feedback')).toHaveText('Süre doldu!', { timeout: 7000 })
  await expectQuestion(page, 2)
})

test('bağlantı kopunca tekrar denenebilir', async ({ page, context }) => {
  test.skip(!usesRealApi, 'Sahte API çevrimdışı modda da yanıt verir')
  await startGame(page)
  await context.setOffline(true)
  await option(page, 0).click()
  await expect(page.getByRole('alert')).toContainText('Bağlantı koptu')
  await context.setOffline(false)
  await page.getByRole('button', { name: 'Tekrar dene' }).click()
  await expectQuestion(page, 2)
})

test('geri tuşu onay ister', async ({ page }) => {
  await startGame(page)
  await page.goBack()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/\/q$/)

  await page.getByRole('link', { name: 'Oyundan çık' }).click()
  await dialog.getByRole('button', { name: 'Çık' }).click()
  await expect(page.getByRole('heading', { name: 'Kategorini seç, başla' })).toBeVisible()
})

test('klavyeyle oynanır', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Yalnızca masaüstü')
  await startGame(page)
  await page.keyboard.press('2')
  await expect(page.locator('.feedback')).toBeVisible()
  await expectQuestion(page, 2)
  await page.keyboard.press('d')
  await expect(page.locator('.feedback')).toBeVisible()
})

test('seçenekler kısa ekranda kaydırmadan görünür', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Yalnızca telefon')
  await page.setViewportSize({ width: 375, height: 553 })
  await startGame(page)
  await expect(option(page, 3)).toBeInViewport({ ratio: 1 })
})
