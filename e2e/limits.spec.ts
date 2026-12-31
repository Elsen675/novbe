import { expect, test } from '@playwright/test'
import { SHOTS } from '../tools/cams.mjs'

/** docs/QRAFIKA_SPEC.md, bölmə 6: üçbucaq və çəkim hədləri */
const LIMIT = { low: [200_000, 100], medium: [450_000, 180], high: [800_000, 250] } as const
type Win = { __shots: { cam: unknown; frames: number }; __stats: { calls: number; triangles: number } }

for (const [q, [tri, calls]] of Object.entries(LIMIT))
  test(`${q}: hər kadr həddə sığır`, async ({ page }) => {
    const bad: string[] = []
    page.on('console', (m) => m.type() === 'error' && bad.push(m.text()))
    page.on('pageerror', (e) => bad.push(String(e)))
    await page.addInitScript((v) => localStorage.setItem('novbe.settings', JSON.stringify({ quality: v, bob: false, volume: 0 })), q)
    await page.goto('/?seed=7&shots=1')
    await page.getByRole('button', { name: 'Yeni oyun' }).click()
    await page.getByRole('button', { name: 'Növbəyə başla' }).click()
    await page.waitForFunction(() => (window as unknown as Win).__shots?.frames > 2, null, { timeout: 90_000 })
    for (const [name, cam] of SHOTS) {
      await page.evaluate((c) => { const s = (window as unknown as Win).__shots; s.cam = c; s.frames = 0 }, cam)
      await page.waitForFunction(() => (window as unknown as Win).__shots.frames > 3, null, { timeout: 60_000 })
      const s = await page.evaluate(() => ({ ...(window as unknown as Win).__stats }))
      expect(s.triangles, `${name} üçbucaq`).toBeGreaterThan(1000)
      expect(s.triangles, `${name} üçbucaq`).toBeLessThanOrEqual(tri)
      expect(s.calls, `${name} çəkim`).toBeLessThanOrEqual(calls)
    }
    expect(bad).toEqual([])
  })
