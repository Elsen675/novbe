import * as THREE from 'three'

/** Monitorlarda görünən iş ekranları: 3 × 2 atlas. Mətn yox, sətir izləri: oxunmalı heç nə yoxdur. */
const F = '"IBM Plex Sans", sans-serif'
export const SCREENS = 6
let tex: THREE.CanvasTexture | null = null
export function screenAtlas(): THREE.CanvasTexture {
  if (tex) return tex
  const w = 680, h = 386
  const c = document.createElement('canvas')
  c.width = w * 3; c.height = h * 2
  const g = c.getContext('2d')!
  let s = 5
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const bar = (x: number, y: number, bw: number, bh: number, col: string) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, bw, bh, 3); g.fill() }
  const line = (x: number, y: number, len: number, col = '#8fa1a8', t = 5) => { for (let i = x; i < x + len;) { const k = 12 + rnd() * 34; bar(i, y, Math.min(k, x + len - i), t, col); i += k + 6 } }
  const cell = (i: number, title: string, bg: string, head: string, draw: () => void) => {
    g.save(); g.translate((i % 3) * w, Math.floor(i / 3) * h); g.beginPath(); g.rect(0, 0, w, h); g.clip()
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = head; g.fillRect(0, 0, w, 30)
    g.fillStyle = '#fff'; g.font = `600 16px ${F}`; g.fillText(title, 14, 21)
    draw()
    g.fillStyle = '#1d2a30'; g.fillRect(0, h - 22, w, 22); for (let k = 0; k < 6; k++) bar(10 + k * 26, h - 18, 14, 14, ['#5fa3b5', '#d8a94f', '#7fb08a', '#c56b4a', '#8fa1a8', '#d9e4e6'][k]!)
    g.restore()
  }
  cell(0, 'SIEM · Hadisələr', '#f4f6f6', '#0f4c5c', () => {
    g.fillStyle = '#e3eaeb'; g.fillRect(0, 30, 120, h); for (let k = 0; k < 7; k++) line(14, 52 + k * 30, 80, k === 1 ? '#0f4c5c' : '#93a5ab')
    for (let k = 0; k < 13; k++) { if (k % 2) { g.fillStyle = '#e9eeee'; g.fillRect(120, 42 + k * 25, w, 25) } bar(132, 49 + k * 25, 10, 10, ['#7fb08a', '#d8a94f', '#7fb08a', '#c0452f'][Math.floor(rnd() * 4)]!); line(156, 52 + k * 25, 70, '#5e737b'); line(250, 52 + k * 25, 130); line(410, 52 + k * 25, 230 * (0.5 + rnd() * 0.5)) }
  })
  cell(1, 'Şəbəkə axını', '#14262d', '#0d1b20', () => {
    for (let k = 0; k < 3; k++) { bar(16 + k * 220, 46, 206, 62, '#1d363f'); line(28 + k * 220, 60, 80, '#6f929c'); g.fillStyle = ['#8fd0b4', '#e6c476', '#8cc6da'][k]!; g.font = `600 26px ${F}`; g.fillText(['98 %', '1 240', '36'][k]!, 28 + k * 220, 96) }
    bar(16, 122, 646, 226, '#1a3039'); g.strokeStyle = '#27454f'; g.lineWidth = 1; for (let y = 0; y < 5; y++) { g.beginPath(); g.moveTo(30, 150 + y * 42); g.lineTo(650, 150 + y * 42); g.stroke() }
    for (const [col, b, a] of [['#6cc0d8', 250, 40], ['#e0b25c', 300, 22]] as const) { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= 620; x += 8) g.lineTo(30 + x, b - Math.sin(x * 0.02 + b) * a * 0.6 - Math.sin(x * 0.07) * a * 0.3 - rnd() * 9); g.stroke() }
  })
  cell(2, 'Poçt', '#ffffff', '#2f6474', () => {
    g.fillStyle = '#eef2f2'; g.fillRect(0, 30, 230, h); for (let k = 0; k < 8; k++) { if (k === 2) { g.fillStyle = '#d3e3e6'; g.fillRect(0, 36 + k * 42, 230, 42) } bar(12, 46 + k * 42, 22, 22, ['#c56b4a', '#5c8f94', '#d8a94f', '#7a8f6a'][k % 4]!); line(44, 48 + k * 42, 110, '#4d636b', 6); line(44, 62 + k * 42, 170, '#a4b3b8', 4) }
    line(256, 56, 260, '#33464e', 9); for (let k = 0; k < 10; k++) line(256, 92 + k * 18, 380 * (k % 4 === 3 ? 0.4 : 0.8 + rnd() * 0.2)); bar(256, 290, 120, 30, '#2f6474')
  })
  cell(3, 'Hesabat', '#ffffff', '#3f7a58', () => {
    g.strokeStyle = '#d5dddd'; for (let x = 0; x < 9; x++) { g.beginPath(); g.moveTo(x * 84, 30); g.lineTo(x * 84, h); g.stroke() } for (let y = 0; y < 17; y++) { g.beginPath(); g.moveTo(0, 30 + y * 22); g.lineTo(w, 30 + y * 22); g.stroke() }
    g.fillStyle = '#e1ece5'; g.fillRect(0, 30, w, 22); for (let y = 0; y < 15; y++) for (let x = 0; x < 8; x++) if (rnd() > 0.18) bar(x * 84 + (x ? 40 : 8), 38 + y * 22, x ? 36 : 60 * (0.6 + rnd() * 0.4), 6, y ? '#81939a' : '#3f5a4a')
    bar(400, 180, 250, 150, '#f7faf9'); for (let k = 0; k < 8; k++) { const b = 30 + rnd() * 90; bar(416 + k * 28, 316 - b, 18, b, k % 2 ? '#5c8f94' : '#d8a94f') }
  })
  cell(4, 'Müqavilə.docx', '#cfd8da', '#34505c', () => {
    g.fillStyle = '#e6ebec'; g.fillRect(0, 30, w, 34); for (let k = 0; k < 14; k++) bar(14 + k * 30, 40, 18, 14, '#9fb0b6')
    g.fillStyle = '#fff'; g.fillRect(150, 78, 380, h); line(190, 104, 180, '#33464e', 9); for (let k = 0; k < 14; k++) if (k % 5 !== 4) line(190, 130 + k * 16, 300 * (k % 5 === 3 ? 0.5 : 0.85 + rnd() * 0.15), '#8d9da3', 4)
  })
  cell(5, 'Anbar · Yüklər', '#f7f6f2', '#8a5a34', () => {
    for (let k = 0; k < 4; k++) { bar(14 + k * 164, 44, 152, 54, '#ffffff'); line(26 + k * 164, 56, 70, '#a4937f'); line(26 + k * 164, 74, 50, '#5a4a3a', 12) }
    for (let y = 0; y < 5; y++) for (let x = 0; x < 11; x++) bar(14 + x * 59, 114 + y * 47, 53, 40, ['#c0593a', '#3b7f94', '#d9a441', '#e6dfd0', '#9fb0a0', '#e6dfd0'][Math.floor(rnd() * 6)]!)
  })
  tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}
