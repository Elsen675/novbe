import { expect, test, type Page } from '@playwright/test'

/** Konsol xətası və xarici sorğu olmamalıdır */
function watch(page: Page) {
  const bad: string[] = []
  page.on('console', (m) => m.type() === 'error' && bad.push(m.text()))
  page.on('pageerror', (e) => bad.push(String(e)))
  page.on('request', (r) => { if (!/^(http:\/\/localhost:4173|data:|blob:)/.test(r.url())) bad.push('xarici sorğu: ' + r.url()) })
  return bad
}
async function sit(page: Page) {
  await page.locator('canvas.office, .office canvas').first().waitFor()
  await expect(async () => {
    await page.keyboard.down('KeyW')
    await page.waitForTimeout(500)
    await page.keyboard.up('KeyW')
    await expect(page.locator('.prompt')).toContainText('masasına otur', { timeout: 300 })
  }).toPass({ timeout: 30_000 })
  await page.keyboard.press('KeyE')
  await expect(page.locator('.desktop')).toBeVisible({ timeout: 15_000 })
}
const tool = (page: Page, name: string) => page.locator('.dock').getByRole('button', { name }).click()
const save = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('novbe.save')!))

test('yeni oyun, hazırlıq, Hadisə 1 tam keçilir, yenilənəndə davam edir', async ({ page }) => {
  const bad = watch(page)
  await page.goto('/?seed=7')
  await page.getByRole('button', { name: 'Yeni oyun' }).click()
  await page.getByRole('button', { name: 'Növbəyə başla' }).click()
  await sit(page)
  // Hazırlıq: real tiketi axıra qədər apar
  await expect(page.locator('.tasks')).toBeVisible()
  await page.getByRole('button', { name: /svc\.scan hesabı/ }).click()
  await page.getByRole('button', { name: 'Üzərimə götürürəm' }).click()
  await tool(page, 'SIEM')
  await page.getByLabel('Log axtarışı').fill('user=svc.scan')
  await page.locator('.logs tbody tr').first().click()
  await page.getByRole('button', { name: 'Dəlil kimi bərkit' }).click()
  await page.getByRole('button', { name: 'Kimindir?' }).click()
  await page.locator('.side').getByRole('button', { name: 'Dəlil kimi bərkit' }).click()
  await page.locator('.side').getByRole('button', { name: 'Zəng et' }).click()
  await page.getByRole('button', { name: /skaner hesabı girməyə çalışır/ }).click()
  await expect(page.locator('.talk')).toContainText('köhnə parol')
  await tool(page, 'Tiket növbəsi')
  await page.getByRole('button', { name: /svc\.scan hesabı/ }).click()
  await page.getByLabel('Yalançı həyəcan').check()
  await page.locator('.pinpick input').first().check()
  await page.getByPlaceholder('Nə gördün').fill('Köhnə parolla işləyən skaner.')
  await page.locator('.card').getByRole('button', { name: 'Tiketi bağla' }).click()
  await page.getByRole('button', { name: 'Növbəni təhvil ver' }).click()
  await page.getByRole('button', { name: 'Bəli, et' }).click()
  await expect(page.getByRole('heading', { name: 'İlk gün bitdi' })).toBeVisible()

  // Hadisə 1
  await page.getByRole('button', { name: /Növbəti növbə/ }).click()
  await page.getByRole('button', { name: 'Növbəyə başla' }).click()
  await sit(page)
  await tool(page, 'Poçt təhlükəsizliyi')
  await page.locator('.list').getByRole('button', { name: /təsdiq tələb olunur/ }).click()
  await expect(page.locator('.kv')).toContainText('fail')
  await page.locator('.detail').getByRole('button', { name: 'Dəlil kimi bərkit' }).click()
  await page.getByRole('button', { name: 'Hamıdan geri çək' }).click()
  await page.getByRole('button', { name: 'Kim girib?' }).click()
  await page.locator('.logs tr', { hasText: 'POST' }).first().click()
  const victim = (await page.locator('.side dd button.mono').nth(1).innerText()).trim()
  await page.locator('.side').getByRole('button', { name: 'Dəlil kimi bərkit' }).click()

  // Səhifəni yeniləyəndə eyni yerdən davam
  const before = await save(page)
  await page.reload()
  await page.getByRole('button', { name: /Davam et/ }).click()
  await page.getByRole('button', { name: 'Növbəyə qayıt' }).click()
  const after = await save(page)
  expect(after.current.seed).toBe(before.current.seed)
  expect(after.current.actions.length).toBeGreaterThanOrEqual(before.current.actions.length)
  await sit(page)
  await expect(page.locator('.dock').getByRole('button', { name: 'Dəftər' })).toContainText('2')

  await tool(page, 'Hesab idarəetməsi')
  await page.getByLabel('Hesab axtar').fill(victim)
  await page.locator('.list').getByRole('button').first().click()
  await expect(page.locator('.detail')).toContainText('xarici, ilk dəfə')
  await page.getByRole('button', { name: 'Parolu sıfırla' }).click()
  await page.getByRole('button', { name: 'Sessiyaları bağla' }).click()
  await expect(page.locator('.detail')).toContainText('Açıq sessiya yoxdur')
  await page.getByRole('button', { name: 'Növbəni təhvil ver' }).click()
  await page.getByRole('button', { name: 'Bəli, et' }).click()
  await expect(page.locator('.report h1')).toContainText('dayandırıldı')
  await page.getByRole('button', { name: 'Bax, burada idi' }).first().click()
  await expect(page.locator('.was')).toBeVisible()
  await page.getByLabel('Öz izahın').fill('Saxta məktub gəldi, parol oğurlandı, sessiyanı bağladım.')
  await page.getByRole('button', { name: /nümunəni göstər/ }).click()
  await expect(page.getByRole('heading', { name: 'Nümunə izah' })).toBeVisible()
  expect((await save(page)).results.h1.reflection).toContain('Saxta məktub')
  expect(bad).toEqual([])
})

test('3D ofis büdcəyə sığır və hərəkət işləyir', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('novbe.settings', JSON.stringify({ fps: true })))
  await page.goto('/?seed=9')
  await page.getByRole('button', { name: 'Yeni oyun' }).click()
  await page.getByRole('button', { name: 'Növbəyə başla' }).click()
  for (const room of ['SOC otağı', 'Açıq ofis', 'Rəhbər otağı', 'Qəbul']) {
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: room, exact: true }).click()
    await page.waitForTimeout(1200)
    const t = await page.locator('.fps').innerText()
    const [, calls, tri] = /· (\d+) çəkim · (\d+) min/.exec(t)!
    expect(Number(calls), t).toBeLessThan(180) // QRAFIKA_SPEC bölmə 6, "Orta"
    expect(Number(tri), t).toBeLessThan(450)
  }
})
