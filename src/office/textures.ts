import * as THREE from 'three'
import type { Sim } from '../sim/engine'
import { visibleState } from './interact'

const FONT = '"IBM Plex Sans", sans-serif'
function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export function signTexture(text: string, bg = '#0f4c5c', fg = '#ffffff'): THREE.CanvasTexture {
  return canvas(512, 96, (g) => {
    g.fillStyle = bg
    g.fillRect(0, 0, 512, 96)
    g.fillStyle = fg
    g.font = `600 46px ${FONT}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, 256, 50, 480)
  })
}
export function statusTexture(icon: string, text: string, bg: string): THREE.CanvasTexture {
  return canvas(256, 156, (g) => {
    g.fillStyle = bg
    g.fillRect(0, 0, 256, 156)
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.font = `700 70px ${FONT}`
    g.fillText(icon, 128, 82)
    g.font = `600 30px ${FONT}`
    g.fillText(text, 128, 130, 240)
  })
}

/** Pəncərədən görünən dəniz və liman */
export function seaTexture(): THREE.CanvasTexture {
  return canvas(4096, 768, (g) => {
    const lin = (y0: number, y1: number, ...c: string[]) => { const s = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => s.addColorStop(i / (c.length - 1), v)); return s }
    const HZ = 430
    g.fillStyle = lin(0, HZ, '#5fa3cf', '#a9d0e4', '#f7ead2')
    g.fillRect(0, 0, 4096, HZ)
    let r = 11
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
    for (let c = 0; c < 16; c++) { // buludlar
      const x = rnd() * 4096, y = 60 + rnd() * 210, s = 40 + rnd() * 70
      for (let i = 0; i < 14; i++) {
        const px = x + (rnd() - 0.5) * s * 6, py = y + (rnd() - 0.6) * s * 0.6, pr = s * (0.4 + rnd() * 0.7)
        const q = g.createRadialGradient(px, py, 0, px, py, pr)
        q.addColorStop(0, 'rgba(255,252,246,.42)'); q.addColorStop(1, 'rgba(255,252,246,0)')
        g.fillStyle = q; g.fillRect(px - pr, py - pr, pr * 2, pr * 2)
      }
    }
    for (const [c, h, k] of [['#b9cdd0', 60, 0.004], ['#93b0b5', 36, 0.007]] as const) { // uzaq sahil
      g.fillStyle = c; g.beginPath(); g.moveTo(0, HZ)
      for (let x = 0; x <= 4096; x += 16) g.lineTo(x, HZ - h * (0.45 + 0.35 * Math.sin(x * k) + 0.2 * Math.sin(x * k * 3.1 + 2)))
      g.lineTo(4096, HZ); g.fill()
    }
    g.fillStyle = lin(HZ, 768, '#a8d0d4', '#4f97a8', '#2b6c81')
    g.fillRect(0, HZ, 4096, 338)
    for (let i = 0; i < 900; i++) { const y = HZ + 3 + rnd() ** 1.6 * 330, w = 8 + (y - HZ) * 0.35 * rnd(); g.fillStyle = `rgba(255,255,255,${0.1 + rnd() * 0.25})`; g.fillRect(rnd() * 4096, y, w, 1 + (y - HZ) / 150) }
    // liman: konteynerlər və kranlar
    g.fillStyle = '#8b8f8a'; g.fillRect(120, HZ + 2, 1250, 22); g.fillRect(2500, HZ + 2, 900, 22)
    const cols = ['#c0593a', '#3b7f94', '#d9a441', '#6d7f86', '#e6dfd0', '#497a5c']
    for (const [x0, n] of [[150, 30], [2540, 20]] as const) for (let i = 0; i < n; i++) for (let k = 0; k < 1 + Math.floor(rnd() * 4); k++) {
      g.fillStyle = cols[Math.floor(rnd() * 6)]!; g.fillRect(x0 + i * 38, HZ + 2 - (k + 1) * 15, 36, 14)
      g.fillStyle = 'rgba(0,0,0,.13)'; for (let s = 3; s < 36; s += 5) g.fillRect(x0 + i * 38 + s, HZ + 2 - (k + 1) * 15, 1.5, 14)
    }
    for (const x of [330, 640, 980, 2700, 3080]) {
      g.strokeStyle = '#c65f3c'; g.lineWidth = 7
      g.beginPath(); g.moveTo(x, HZ + 4); g.lineTo(x + 8, HZ - 130); g.moveTo(x + 74, HZ + 4); g.lineTo(x + 66, HZ - 130); g.moveTo(x - 110, HZ - 130); g.lineTo(x + 130, HZ - 130); g.moveTo(x + 4, HZ - 60); g.lineTo(x + 70, HZ - 60); g.stroke()
      g.lineWidth = 3; g.beginPath(); g.moveTo(x - 105, HZ - 130); g.lineTo(x + 38, HZ - 180); g.lineTo(x + 126, HZ - 130); g.moveTo(x - 60, HZ - 130); g.lineTo(x - 60, HZ - 70); g.stroke()
    }
    // gəmi
    g.fillStyle = '#34505c'; g.beginPath(); g.moveTo(1690, HZ + 8); g.lineTo(2210, HZ + 8); g.lineTo(2180, HZ + 52); g.lineTo(1725, HZ + 52); g.fill()
    g.fillStyle = '#b3482f'; g.fillRect(1722, HZ + 44, 461, 9)
    g.fillStyle = '#f2efe6'; g.fillRect(2110, HZ - 48, 62, 56); g.fillStyle = '#34505c'; g.fillRect(2116, HZ - 40, 50, 9); g.fillRect(2130, HZ - 68, 18, 20)
    for (let i = 0; i < 10; i++) for (let k = 0; k < 1 + (i * 7) % 3; k++) { g.fillStyle = cols[(i * 5 + k) % 6]!; g.fillRect(1725 + i * 37, HZ - 9 - k * 17, 35, 16) }
  })
}
/** Divar şəkilləri: mücərrəd dəniz mənzərələri */
export function artTexture(n: number): THREE.CanvasTexture {
  return canvas(384, 256, (g) => {
    const p = [['#f0e2c8', '#d98f5c', '#2f6474', '#17404d'], ['#e8ece6', '#9cc3bd', '#e0a84d', '#34505c'], ['#f3dfd2', '#c56b4a', '#5c8f94', '#2b3f49']][n % 3]!
    g.fillStyle = p[0]!; g.fillRect(0, 0, 384, 256)
    g.fillStyle = p[1]!; g.beginPath(); g.arc(120 + n * 60, 96, 46, 0, 7); g.fill()
    for (let k = 0; k < 3; k++) { g.globalAlpha = 0.9; g.fillStyle = k === 1 ? p[3]! : p[2]!; g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 384; x += 8) g.lineTo(x, 140 + k * 34 + Math.sin(x * 0.02 + k * 2 + n) * 18); g.lineTo(384, 256); g.fill() }
  })
}
/** Lövhə: marker sxemi (oxunası mətn yoxdur) */
export function boardTexture(): THREE.CanvasTexture {
  return canvas(768, 384, (g) => {
    g.fillStyle = '#fbfcfb'; g.fillRect(0, 0, 768, 384)
    g.lineWidth = 5; g.lineJoin = 'round'
    const b = (x: number, y: number, w: number, h: number, c: string) => { g.strokeStyle = c; g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x + 14, y + h / 2); for (let i = 0; i < 5; i++) g.lineTo(x + 14 + ((i + 1) * (w - 28)) / 5, y + h / 2 + (i % 2 ? 6 : -6)); g.stroke() }
    b(40, 50, 140, 70, '#2f6474'); b(260, 50, 140, 70, '#2f6474'); b(260, 210, 140, 70, '#c0452f'); b(40, 210, 140, 70, '#3f7a58')
    g.strokeStyle = '#33464e'; g.beginPath(); g.moveTo(184, 85); g.lineTo(254, 85); g.moveTo(330, 124); g.lineTo(330, 204); g.moveTo(256, 245); g.lineTo(186, 245); g.stroke()
    ;['#f2d16b', '#f0a58a', '#a9d3c0', '#f2d16b', '#a9cfe0', '#f0a58a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(470 + (i % 3) * 88, 50 + Math.floor(i / 3) * 96, 72, 72); g.fillStyle = 'rgba(40,50,55,.5)'; for (let k = 0; k < 3; k++) g.fillRect(480 + (i % 3) * 88, 68 + Math.floor(i / 3) * 96 + k * 15, 52 - k * 10, 4) })
    g.strokeStyle = '#3f7a58'; g.beginPath(); g.moveTo(470, 340); g.lineTo(540, 320); g.lineTo(610, 330); g.lineTo(720, 280); g.stroke()
  })
}

/** Divardakı böyük şəbəkə xəritəsi */
export function drawWallMap(c: HTMLCanvasElement, sim: Sim) {
  const g = c.getContext('2d')!
  g.fillStyle = '#12303a'
  g.fillRect(0, 0, 1024, 540)
  g.font = `600 26px ${FONT}`
  g.textAlign = 'left'
  g.fillStyle = '#dfeaec'
  g.fillText('ŞƏBƏKƏ', 24, 40)
  const node = (x: number, y: number, w: number, id: string, label: string) => {
    const st = visibleState(sim, id)
    g.fillStyle = st ? st.color : '#2c6e63'
    g.fillRect(x, y, w, 56)
    g.fillStyle = '#fff'
    g.font = `600 20px ${FONT}`
    g.fillText(`${st ? st.icon : '✓'} ${label}`, x + 10, y + 25, w - 16)
    g.font = `400 16px ${FONT}`
    g.fillText(st ? st.text : 'işləyir', x + 10, y + 46, w - 16)
  }
  const seg = (x: number, y: number, w: number, h: number, name: string, cut: boolean) => {
    g.strokeStyle = cut ? '#d9a15a' : '#54767f'
    g.lineWidth = cut ? 5 : 2
    g.setLineDash(cut ? [14, 9] : [])
    g.strokeRect(x, y, w, h)
    g.setLineDash([])
    g.fillStyle = '#b9ced3'
    g.font = `600 18px ${FONT}`
    g.fillText(name + (cut ? ' · AYRILIB' : ''), x + 10, y + 22)
  }
  seg(24, 60, 470, 224, 'SERVER', sim.cutSegs.has('server'))
  ;['DC-01', 'MAIL-01', 'FILE-01', 'DB-01', 'WMS-01'].forEach((id, i) => node(36 + (i % 3) * 152, 92 + Math.floor(i / 3) * 70, 142, id, id))
  seg(514, 60, 230, 224, 'DMZ', sim.cutSegs.has('dmz'))
  node(528, 92, 200, 'WEB-01', 'WEB-01')
  seg(764, 60, 236, 224, 'NÜSXƏ', sim.cutSegs.has('backup'))
  node(778, 92, 206, 'BKP-01', 'BKP-01')
  seg(24, 300, 976, 216, 'OFİS', sim.cutSegs.has('ofis'))
  sim.staff.filter((p) => p.host).forEach((p, i) => {
    const st = visibleState(sim, p.host!)
    const x = 40 + (i % 12) * 80, y = 334 + Math.floor(i / 12) * 60
    g.fillStyle = st ? st.color : '#2c6e63'
    g.fillRect(x, y, 70, 48)
    g.fillStyle = '#fff'
    g.font = `600 17px ${FONT}`
    g.fillText(p.host!.slice(3), x + 8, y + 21)
    g.fillText(st ? st.icon : '·', x + 46, y + 40)
  })
}
