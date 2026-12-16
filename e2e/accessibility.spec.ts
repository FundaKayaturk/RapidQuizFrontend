import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

import { useFakeApi } from './fakeApi'

// Renkler animasyon ortasında ölçülmesin; aynı zamanda azaltılmış hareket de denenmiş olur.
test.use({ contextOptions: { reducedMotion: 'reduce' } })
test.beforeEach(({ page }) => useFakeApi(page))

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.html).join(' | ')}`)
  expect(found).toEqual([])
}

test('ana sayfa', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.card')).toHaveCount(5)
  await expectAccessible(page)
})

test('oyun, sonuç ve scoreboard', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/play/software')
  await expect(page.locator('.count')).toBeVisible()
  await expectAccessible(page)

  for (let number = 1; number <= 20; number++) {
    await expect(page.getByText(`${number}/20`)).toBeVisible({ timeout: 10_000 })
    const option = page.locator('.option').nth(number === 2 ? 1 : 0)
    await expect(option).toBeEnabled()
    if (number === 1) await expectAccessible(page)
    if (number === 3) {
      await page.getByRole('link', { name: 'Oyundan çık' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expectAccessible(page)
      await page.keyboard.press('Escape')
      // Denetim sürerken soru kapanmış olabilir
      if (!(await page.getByText('3/20').isVisible()) || (await option.isDisabled())) continue
    }
    await option.click({ timeout: 2000 }).catch(() => {})
  }

  await expect(page.getByLabel(/hangi isimle/)).toBeVisible({ timeout: 15_000 })
  await expectAccessible(page)
  await page.getByLabel(/hangi isimle/).fill('E')
  await page.getByRole('button', { name: 'Skorumu kaydet' }).click()
  await expect(page.locator('#name-message.error')).toBeVisible()
  await expectAccessible(page)

  await page.getByLabel(/hangi isimle/).fill('Ece')
  await page.getByRole('button', { name: 'Skorumu kaydet' }).click()
  await expect(page.locator('.row.mine')).toBeVisible()
  await expectAccessible(page)
})
