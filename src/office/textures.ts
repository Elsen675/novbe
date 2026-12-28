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
  return canvas(2048, 256, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 150)
    sky.addColorStop(0, '#a9cfe0')
    sky.addColorStop(1, '#eef1e6')
    g.fillStyle = sky
    g.fillRect(0, 0, 2048, 150)
    const sea = g.createLinearGradient(0, 150, 0, 256)
    sea.addColorStop(0, '#7fb0bb')
    sea.addColorStop(1, '#3f7f8f')
    g.fillStyle = sea
    g.fillRect(0, 150, 2048, 106)
    g.fillStyle = 'rgba(255,255,255,.25)'
    for (let i = 0; i < 90; i++) g.fillRect((i * 367) % 2048, 160 + ((i * 53) % 90), 26 + (i % 5) * 9, 1.5)
    g.fillStyle = '#6f8d96'
    for (const x of [180, 260, 1250, 1330, 1410]) { // liman kranları
      g.fillRect(x, 92, 5, 60); g.fillRect(x + 26, 92, 5, 60); g.fillRect(x - 24, 90, 88, 5); g.fillRect(x + 8, 74, 4, 18)
    }
    const cols = ['#b3603f', '#3f7f8f', '#c79a4b', '#6d7f86']
    for (let i = 0; i < 26; i++) { g.fillStyle = cols[i % 4]!; g.fillRect(90 + i * 17, 140 - (i % 3) * 9, 16, 10 + (i % 3) * 9) }
    g.fillStyle = '#4b6570'
    g.fillRect(800, 138, 190, 14); g.fillRect(950, 116, 26, 22)
    g.fillStyle = '#b3603f'; g.fillRect(820, 126, 110, 12)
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
