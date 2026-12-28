import { expect, test } from '@playwright/test'

const IDS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'final']
const TOOLS = ['Tiket növbəsi', 'SIEM', 'EDR', 'Poçt təhlükəsizliyi', 'Hesab idarəetməsi', 'Firewall', 'Şəbəkə xəritəsi', 'Reputasiya yoxlaması', 'Ehtiyat nüsxələr', 'Telefon', 'Dəftər']

/** Hər növbə: bütün alətlər açılır, səhifə eninə daşmır, konsolda xəta və xarici sorğu yoxdur, hesabat çıxır */
for (const id of IDS)
  test(`${id}: alətlər və hesabat`, async ({ page }) => {
    const bad: string[] = []
    page.on('console', (m) => m.type() === 'error' && bad.push(m.text()))
    page.on('pageerror', (e) => bad.push(String(e)))
    page.on('request', (r) => { if (!/^(http:\/\/localhost:4173|data:|blob:)/.test(r.url())) bad.push(r.url()) })
    await page.addInitScript((sid) => {
      if (localStorage.getItem('novbe.save')) return
      localStorage.setItem('novbe.settings', JSON.stringify({ quality: 'low' }))
      localStorage.setItem('novbe.save', JSON.stringify({ v: 1, campaignSeed: 5, results: {}, current: { id: sid, seed: 7, carry: {}, meters: { business: 100, data: 100, trust: 100 }, actions: [], t: 2400 } }))
    }, id)
    await page.goto('/')
    await page.getByRole('button', { name: /Davam et/ }).click()
    await page.getByRole('button', { name: 'Növbəyə qayıt' }).click()
    await page.locator('.office canvas').waitFor()
    await expect(async () => {
      await page.keyboard.down('KeyW')
      await page.waitForTimeout(400)
      await page.keyboard.up('KeyW')
      await expect(page.locator('.prompt')).toContainText('masasına otur', { timeout: 300 })
    }).toPass({ timeout: 30_000 })
    await page.keyboard.press('KeyE')
    await expect(page.locator('.desktop')).toBeVisible({ timeout: 15_000 })
    for (const t of TOOLS) {
      await page.locator('.dock').getByRole('button', { name: t }).click()
      await expect(page.locator('.tool-head h1')).toHaveText(t)
      const row = page.locator('.list .row').nth(1)
      if (await row.count()) await row.click()
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(wide, t).toBeLessThanOrEqual(0)
    }
    await page.locator('.dock').getByRole('button', { name: 'SIEM' }).click()
    await page.keyboard.press('KeyT')
    await expect(page.getByRole('dialog', { name: 'Təlimat qovluğu' })).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Növbəni təhvil ver' }).click()
    await page.getByRole('button', { name: 'Bəli, et' }).click()
    await expect(page.locator('.report h1')).toBeVisible()
    expect(bad).toEqual([])
  })
