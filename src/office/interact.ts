import type { Sim } from '../sim/engine'
import { COMPANY } from '../config'
import { DESKS, RACKS, SOC_DESK } from './layout'

export type Use =
  | { kind: 'sit' }
  | { kind: 'phone' }
  | { kind: 'playbook' }
  | { kind: 'talk'; who: string }
  | { kind: 'desk'; device: string; who: string }
  | { kind: 'server'; device: string }
  | { kind: 'door' }
  | { kind: 'cards' }
  | { kind: 'map' }
export interface Spot { id: string; x: number; y: number; z: number; r: number; label: string; use: Use }

/** Ofisdə E ilə istifadə olunan hər şey. 3D açılmasa, eyni siyahı 2D menyuda göstərilir. */
export function spots(sim: Sim): Spot[] {
  const out: Spot[] = [
    { id: 'sit', x: SOC_DESK.x - 0.1, y: 1.15, z: SOC_DESK.z, r: 2.4, label: 'İş masasına otur', use: { kind: 'sit' } },
    { id: 'phone', x: SOC_DESK.x + 0.1, y: 0.85, z: SOC_DESK.z - 1.05, r: 2, label: 'Telefonu götür', use: { kind: 'phone' } },
    { id: 'binder', x: SOC_DESK.x + 0.12, y: 0.85, z: SOC_DESK.z + 1.02, r: 2, label: 'Təlimat qovluğunu aç', use: { kind: 'playbook' } },
    { id: 'wallmap', x: 0.1, y: 1.7, z: SOC_DESK.z, r: 2.6, label: 'Şəbəkə xəritəsinə bax', use: { kind: 'map' } },
    { id: 'rauf', x: 8.2, y: 1.2, z: 18.9, r: 2.4, label: 'Rauf bəylə danış', use: { kind: 'talk', who: 'rauf' } },
    { id: 'door', x: 14, y: 1.25, z: 14.45, r: 2, label: 'Server otağının qapısı (kart)', use: { kind: 'door' } },
    { id: 'rehber', x: 21.5, y: 1.2, z: 18.9, r: 3, label: 'Direktorla danış', use: { kind: 'talk', who: 'rehber' } },
    { id: 'qebul', x: 29, y: 1.3, z: 18.2, r: 3, label: `Qəbul: Həsən əmi (${COMPANY})`, use: { kind: 'talk', who: 'qebul' } },
    { id: 'reader', x: 31.7, y: 1.25, z: 13.6, r: 2, label: 'Giriş kartı oxuyucusu', use: { kind: 'cards' } },
  ]
  for (const p of sim.staff) {
    if (p.desk === null) continue
    const d = DESKS[p.desk]!
    const f = d.ry === 0 ? 1 : -1
    out.push({ id: p.host!, x: d.x, y: 1.05, z: d.z + f * 0.45, r: 2.1, label: `${p.name}, ${p.dept}`, use: { kind: 'desk', device: p.host!, who: p.id } })
  }
  for (const r of RACKS) r.ids.forEach((id, i) => out.push({ id, x: r.x, y: r.ids.length === 1 ? 1.3 : i ? 0.75 : 1.55, z: r.z - 0.5, r: 2.1, label: `${id}: ${sim.devices[id]!.label}`, use: { kind: 'server', device: id } }))
  return out
}

/** Baxış istiqamətinə ən yaxın olan yer */
export function aim(list: Spot[], px: number, py: number, pz: number, dx: number, dy: number, dz: number): Spot | null {
  let best: Spot | null = null
  let score = 0.88
  for (const s of list) {
    const vx = s.x - px, vy = s.y - py, vz = s.z - pz
    const len = Math.hypot(vx, vy, vz)
    if (len > s.r) continue
    const cos = (vx * dx + vy * dy + vz * dz) / (len || 1)
    if (cos > score) { score = cos; best = s }
  }
  return best
}

/** Oyunçunun ekranda gözlə görə biləcəyi vəziyyət: ikon + mətn */
export function visibleState(sim: Sim, id: string): { icon: string; text: string; color: string } | null {
  const d = sim.devices[id]
  if (!d) return null
  if (d.off) return { icon: '○', text: 'SÖNÜLÜ', color: '#20282b' }
  if (d.busyWith === 'reimage') return { icon: '↻', text: 'QURULUR', color: '#1f5f8b' }
  if (d.busyWith === 'restore') return { icon: '↻', text: 'BƏRPA', color: '#1f5f8b' }
  if (d.encrypted) return { icon: '✕', text: 'KİLİDLİ', color: '#9b2f22' }
  if (d.cableOut) return { icon: '⌁', text: 'KABEL YOX', color: '#5a666b' }
  if (d.isolated) return { icon: '‖', text: 'TƏCRİD', color: '#5a666b' }
  if (d.kind === 'pc' && d.infected) return { icon: '?', text: 'YAVAŞ İŞLƏYİR', color: '#a8691c' }
  if (id === 'WEB-01' && sim.web.served < 0.9) return { icon: '!', text: 'YÜKLƏNİB', color: '#b8701a' }
  if (d.kind === 'server' && sim.cutSegs.has(d.seg)) return { icon: '‖', text: 'AYRILIB', color: '#5a666b' }
  return null
}

export function tension(sim: Sim): number {
  const bad = Object.values(sim.devices).reduce((n, d) => n + (d.encrypted ? 3 : 0) + (!sim.online(d.id) && d.kind !== 'pc' ? 2 : 0), 0)
  return Math.min(1, bad / 8 + (100 - sim.meters.business) / 100 + (sim.web.served < 0.8 ? 0.3 : 0))
}
