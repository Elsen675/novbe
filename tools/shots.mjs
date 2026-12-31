// npm run shots -- <mərhələ adı> [quality,quality] [kadr,kadr]
// Əvvəlcə `npm run build`. 8 sabit kadrı docs/shots/<mərhələ>/<rejim>-<n>-<ad>.jpg kimi çəkir.
import { mkdirSync, writeFileSync } from 'node:fs'
import { preview } from 'vite'
import { chromium } from '@playwright/test'

const [stage = 'son', qs = 'high,medium', only = ''] = process.argv.slice(2)
const P = Math.PI
export const SHOTS = [
  ['1-soc', { x: 7.6, y: 1.62, z: 16.4, yaw: 1.72, pitch: -0.12 }],
  ['2-soc-masa', { x: 3.98, y: 1.22, z: 17.5, yaw: P / 2, pitch: -0.06 }],
  ['3-aciq-ofis', { x: 1.2, y: 1.62, z: 6.6, yaw: -P / 2 + 0.12, pitch: -0.1 }],
  ['4-isci', { x: 7.75, y: 1.45, z: 5.35, yaw: 0.72, pitch: -0.24 }],
  ['5-pencere', { x: 12.6, y: 1.62, z: 6.2, yaw: 0.42, pitch: -0.2 }],
  ['6-dehliz', { x: 24.2, y: 1.62, z: 13.3, yaw: P / 2, pitch: -0.06 }],
  ['7-server', { x: 15.9, y: 1.62, z: 15.3, yaw: P - 0.5, pitch: -0.08 }],
  ['8-rehber', { x: 23.9, y: 1.62, z: 15.2, yaw: P - 0.72, pitch: -0.14 }],
]
const dir = `docs/shots/${stage}`
mkdirSync(dir, { recursive: true })
const server = await preview({ preview: { port: 4176, strictPort: true }, logLevel: 'error' })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const report = {}
try {
  await Promise.all(qs.split(',').map(async (q) => {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    page.setDefaultTimeout(60_000)
    page.on('pageerror', (e) => console.log(q, 'XƏTA', e.message))
    page.on('console', (m) => m.type() === 'error' && console.log(q, 'KONSOL', m.text().slice(0, 400)))
    await page.addInitScript((v) => { localStorage.setItem('novbe.settings', JSON.stringify({ quality: v, bob: false, volume: 0 })) }, q)
    await page.goto('http://localhost:4176/?seed=7&shots=1')
    await page.getByRole('button', { name: 'Yeni oyun' }).click()
    await page.getByRole('button', { name: 'Növbəyə başla' }).click()
    await page.waitForFunction(() => window.__shots.frames > 2)
    for (const [name, cam] of SHOTS) {
      if (only && !only.split(',').includes(name[0])) continue
      await page.evaluate((c) => { window.__shots.cam = c; window.__shots.frames = 0 }, cam)
      await page.waitForFunction(() => window.__shots.frames > 4)
      await page.screenshot({ path: `${dir}/${q}-${name}.jpg`, type: 'jpeg', quality: 88 })
      report[`${q}-${name}`] = await page.evaluate(() => `${window.__stats.calls} çəkim, ${Math.round(window.__stats.triangles / 1000)} min üçbucaq`)
    }
  }))
  console.log(report)
  if (!only) writeFileSync(`${dir}/olculer.json`, JSON.stringify(report, null, 1) + '\n')
} finally {
  await browser.close()
  await server.close()
}
