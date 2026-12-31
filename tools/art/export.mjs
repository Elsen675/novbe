// src/office/props.ts → JSON (koordinatların tək mənbəyi TypeScript faylıdır)
import { writeFileSync, mkdirSync } from 'node:fs'
import { createServer } from 'vite'
const dir = process.env.ART_WORK ?? '/tmp/novbe-art'
mkdirSync(dir, { recursive: true })
const s = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const { LAYOUT } = await s.ssrLoadModule('/src/office/props.ts')
writeFileSync(`${dir}/layout.json`, JSON.stringify(LAYOUT))
await s.close()
console.log('layout.json:', LAYOUT.PROPS.length, 'əşya')
