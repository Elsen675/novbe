import { CORR0, CORR1, D, DESKS, DOORS, H, LAMPS, PLANTS, RACKS, ROOMS, SOC_CHAIR, SOC_DESK, TRIM, W, WALLS, roomAt } from './layout'

/** Ofisdəki hər əşya: model adı (tools/art/models.py), yeri və rəngi. Blender işığı da bu siyahıdan hesablayır. */
export interface Prop { m: string; x: number; y: number; z: number; ry?: number; c?: string; s?: number; room?: string; id?: string }
const P = Math.PI
const out: Prop[] = []
const add = (m: string, x: number, y: number, z: number, ry = 0, more: Partial<Prop> = {}) => out.push({ m, x, y, z, ry, ...more })

/* ---- SOC ---- */
const dt = 0.768
const S = SOC_DESK
add('desk_soc', S.x, 0, S.z, P / 2)
add('monitor', S.x - 0.2, dt, S.z - 0.33, P / 2 - 0.13, { id: 'soc0' })
add('monitor', S.x - 0.2, dt, S.z + 0.33, P / 2 + 0.13, { id: 'soc1' })
add('keyboard', S.x + 0.2, dt, S.z + 0.04, P / 2)
add('phone', S.x + 0.1, dt, S.z - 1.05, P / 2 + 0.2)
add('mug', S.x + 0.16, dt, S.z - 0.62, 2.2, { c: '#d8a94f' })
add('binder', S.x + 0.12, dt, S.z + 1.02, P / 2 - 0.1)
add('papers', S.x + 0.22, dt, S.z + 0.68, P / 2 + 0.25)
add('headset', S.x - 0.2, dt - 0.013, S.z - 0.78, 1.1)
add('notebook', S.x + 0.27, dt, S.z - 0.42, P / 2 + 0.12)
add('chair_exec', SOC_CHAIR.x, 0, SOC_CHAIR.z, SOC_CHAIR.ry + 0.25, { c: '#37505c' })
add('wallscreen', 0.1, 1.7, S.z)
add('cabinet', 0.33, 0, 20)
add('binders', 0.34, 1.1, 20)
add('desk_side', 8.9, 0, 18.9, -P / 2)
add('monitor', 9.12, dt, 18.72, -P / 2 + 0.1, { id: 'rauf' })
add('keyboard', 8.74, dt, 18.86, -P / 2)
add('lampdesk', 9.06, dt, 19.6, P / 2 + 0.5)
add('mug', 8.78, dt, 18.3, 1, { c: '#4f8389' })
add('papers', 8.84, dt, 19.36, -P / 2 - 0.15)
add('chair_task', 8.1, 0, 18.9, -P / 2, { c: '#5b7480' })
add('whiteboard', 5.2, 1.62, D - 0.075, P)
add('clock', 7.4, 2.1, D - 0.072, P)
add('bin', 9.6, 0, 17.6)
add('bin', 2.75, 0, 19.15)
for (const z of [15.9, 17.03]) add('acoustic', 9.925, 1.65, z, -P / 2, { c: '#6f8a90' })
for (const x of [2.6, 3.73]) add('acoustic', x, 1.65, D - 0.075, P, { c: '#54707a' })
for (const l of LAMPS) add(l.w > 1.7 ? 'lamp_long' : l.d < 0.3 ? 'lamp_slim' : 'lamp_wide', l.x, H, l.z)
add('vent', 5.1, H, 17.5)
add('smoke', 5.1, H, 16)
add('outlet', 6.6, 0.32, D - 0.072, P)
add('cablebox', 2.55, 0, 17.0, P / 2)

/* ---- Açıq ofis ---- */
const top = 0.755
const FABRICS = ['#4d6f7e', '#4d6f7e', '#5b7480', '#4d6f7e']
DESKS.forEach((d, n) => {
  const f = d.ry === 0 ? 1 : -1
  const put = (m: string, dx: number, y: number, dz: number, ry = 0, more: Partial<Prop> = {}) => add(m, d.x + dx * f, y, d.z + dz * f, d.ry + ry, more)
  put('desk_office', 0, 0, 0)
  put('monitor', ((n * 5) % 3 - 1) * 0.04, top, -0.2, ((n * 7) % 5 - 2) * 0.03, { id: `ws${n}` })
  put('keyboard', -0.05, top, 0.13, ((n * 3) % 3 - 1) * 0.03)
  put('phone', 0.6, top, -0.1, -0.25)
  put('chair_task', 0, 0, 0.7, ((n * 7) % 5 - 2) * 0.05, { c: FABRICS[n % 4]! })
  if (n % 3 !== 1) put('mug', -0.44, top, 0.12 + (n % 4) * 0.03, n, { c: ['#f3efe6', '#c56b4a', '#5c8f94', '#d8a94f'][n % 4]! })
  if (n % 3 === 0) put('papers', -0.6, top, -0.04, 0.1)
  if (n % 4 === 1) put('frame', 0.42, top, -0.3, -0.35)
  if (n % 3 === 1) put('tray', -0.62, top, -0.2, 0)
  if (n % 2 === 0) put('pens', -0.42, top, -0.28)
  if (n % 5 === 2) put('bottle', 0.42, top, 0.05, 0, { c: ['#5c8f94', '#c56b4a', '#dfe3e2'][n % 3]! })
  if (n % 5 === 0) put('notebook', 0.52, top, 0.2, 0.2)
  if (n % 7 === 3) put('plant', -0.66, top, 0.24, n, { s: 0.2 })
  if (n % 5 === 1) put('jacket', 0, 0, 0.7, ((n * 7) % 5 - 2) * 0.05, { c: ['#46525a', '#6d5a48', '#3d4a5c'][n % 3]! })
  if (n % 6 === 4) put('bag', 0.66, 0, 0.62, 0.7)
  if (n % 3 === 2) put('notes', 0.55, 1.02, -0.4, 0)
})
for (const [i, z] of [3.4, 8.3].entries())
  for (const [k, x] of [5.5, 16, 26.5].entries()) {
    add('divider', x, 0, z, 0, { c: ['#9db5b1', '#b7a98f', '#8fa3ad'][(i + k) % 3]! })
    add('bin', x + 2.78, 0, z + 0.3)
  }
for (const [n, [x, z]] of PLANTS.entries()) add('plant', x, 0, z, n * 1.7, { s: 0.95 + (n % 3) * 0.1 })
add('printer', 7.5, 0, 11.6, P)
add('cooler', 13.3, 0, 11.7, P)
add('credenza', 16, 0, 11.72, 0)
add('binders', 16.95, 0.822, 11.72, P / 2)
add('mug', 15.2, 0.822, 11.68, 1, { c: '#c56b4a' }); add('mug', 15.32, 0.822, 11.76, 2.4, { c: '#f3efe6' })
add('plant', 14.6, 0.822, 11.72, 1, { s: 0.36 })
add('coats', 22.4, 0, 11.5, 0.6)
add('whiteboard', 1.75, 1.62, CORR0 - 0.075, P)
add('clock', 16.6, 2.2, CORR0 - 0.072, P)
add('picture', 0.08, 1.65, 5.8, P / 2, { s: 1.35, id: 'art2' })
add('picture', W - 0.08, 1.65, 5.8, -P / 2, { s: 1.35, id: 'art0' })
for (const x of [5.75, 16.75, 27.25]) for (const z of [4, 7.7]) add('vent', x, H, z)
for (const x of [7, 18]) add('smoke', x, H, 5.8)
for (const x of [2.2, 13, 24]) add('outlet', x, 0.32, CORR0 - 0.072, P)
add('exit', 4.2, H, 11.7); add('exit', 19.75, H, 11.7)

/* ---- Dəhliz ---- */
add('picture', 6.8, 1.65, CORR0 + 0.075, 0, { id: 'art0' })
add('picture', 15, 1.65, CORR0 + 0.075, 0, { id: 'art1' })
add('picture', 17.6, 1.65, CORR1 - 0.075, P, { id: 'art2' })
add('bench', 16.7, 0, 14.18)
add('extinguisher', 10.6, 0.25, CORR1 - 0.17, P)
add('reader', 15, 1.25, CORR1 - 0.075, P)
add('plant', 12.8, 0, 12.4, 2, { s: 0.9 })
add('exit', 13.6, H, 13.6, P / 2)
for (const x of [7.5, 21]) add('vent', x, H, 13.2)

/* ---- Server otağı ---- */
for (const r of RACKS) add(r.ids.length > 1 ? 'rack2' : 'rack1', r.x, 0, r.z, P)
add('cabletray', 14, 2.46, 18.2)
add('crac', 10.33, 0, 15.9, P / 2)
add('extinguisher', 17.82, 0.25, 15.4, -P / 2)
add('vent', 12.2, H, 16.4); add('smoke', 15.8, H, 16.4)
add('cablebox', 10.5, 0, 17.1, 0)

/* ---- Rəhbər ---- */
add('rug', 21.5, 0, 17.3, 0, { c: '#4d646e' })
add('desk_boss', 21.5, 0, 18.2)
add('chair_exec', 21.5, 0, 19.1, 0, { c: '#4a3a30' })
add('laptop', 21.62, 0.78, 18.24, 0.08, { id: 'boss' })
add('lampdesk', 22.4, 0.78, 18.2, P)
add('papers', 21.02, 0.78, 18.3, 0.12)
add('mug', 21.12, 0.78, 18.0, 2, { c: '#f3efe6' })
add('pens', 20.72, 0.78, 18.05)
add('frame', 20.62, 0.78, 18.4, 0.5)
add('bookshelf', 18.29, 0, 18.5, P / 2)
add('armchair', 20.8, 0, 16.9, 0.16, { c: '#8a5a3c' })
add('armchair', 22.2, 0, 16.9, -0.16, { c: '#8a5a3c' })
add('slats', 21.5, 0, D - 0.07, P)
add('picture', 24.92, 1.65, 17.6, -P / 2, { s: 1.2, id: 'art1' })
add('door_wood', 22.93, 0, CORR1 + 0.115)
add('vent', 23.4, H, 17)

/* ---- Qəbul ---- */
add('reception', 29, 0, 17.4)
add('monitor', 29.7, 0.765, 17.5, 0, { s: 0.85, id: 'qebul' })
add('keyboard', 29.65, 0.765, 17.66)
add('phone', 28.6, 0.765, 17.55, 0.1)
add('papers', 29.1, 0.765, 17.55, 0.1)
add('mug', 28.3, 1.138, 17.25, 1, { c: '#5c8f94' })
add('plant', 27.8, 1.138, 17.22, 1, { s: 0.28 })
add('sofa', 26.4, 0, 19.85, P, { c: '#6f8790' })
add('table_low', 26.4, 0, 18.4)
add('magazines', 26.25, 0.4, 18.4, 0.3)
add('entry', 31.88, 0, 15, -P / 2)
add('reader', 31.92, 1.25, 13.6, -P / 2)
add('mat_entry', 30.95, 0, 15)
add('extinguisher', 31.82, 0.25, 12.4, -P / 2)
add('clock', 26.4, 2.05, D - 0.072, P)
add('exit', 30.9, H, 15, P / 2)
add('vent', 28.5, H, 17)
add('coats', 30.9, 0, 19.7, 1)

export const PROPS: Prop[] = out.map((p) => ({ ...p, room: p.room ?? roomAt(p.x, p.z) }))

/** tools/art/export.mjs bunu JSON kimi Blender-ə verir */
export const LAYOUT = { W, D, H, CORR0, CORR1, DOORS, ROOMS, LAMPS, WALLS, TRIM, PROPS }
