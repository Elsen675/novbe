/** Ofis planı metrlə. x: qərb → şərq, z: şimal → cənub. */
export const W = 32
export const D = 20.5
export const H = 2.9
export const CORR0 = 12
export const CORR1 = 14.5

export interface Box { x: number; y: number; z: number; w: number; h: number; d: number; c: string; solid?: boolean; ry?: number }

export const ROOMS: { id: string; name: string; x0: number; x1: number; z0: number; z1: number; floor: string; spawn: [number, number, number] }[] = [
  { id: 'open', name: 'Açıq ofis', x0: 0, x1: W, z0: 0, z1: CORR0, floor: '#8f9ea3', spawn: [10.8, 11, 0] },
  { id: 'corridor', name: 'Dəhliz', x0: 0, x1: 25, z0: CORR0, z1: CORR1, floor: '#c9c2b4', spawn: [12, 13.2, 0] },
  { id: 'soc', name: 'SOC otağı', x0: 0, x1: 10, z0: CORR1, z1: D, floor: '#5d6f78', spawn: [6.6, 17.2, Math.PI / 2] },
  { id: 'server', name: 'Server otağı', x0: 10, x1: 18, z0: CORR1, z1: D, floor: '#a9b3b6', spawn: [14, 16, Math.PI] },
  { id: 'ceo', name: 'Rəhbər otağı', x0: 18, x1: 25, z0: CORR1, z1: D, floor: '#8a7460', spawn: [21.5, 16.2, Math.PI] },
  { id: 'reception', name: 'Qəbul', x0: 25, x1: W, z0: CORR0, z1: D, floor: '#c9c2b4', spawn: [27, 14.2, Math.PI * 1.2] },
]
export function roomAt(x: number, z: number): string {
  return ROOMS.find((r) => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1)?.id ?? 'corridor'
}

const WALL = '#e6e3da'
const T = 0.14
const walls: Box[] = []
function wallX(z: number, x0: number, x1: number, gaps: [number, number][] = [], c = WALL) {
  let x = x0
  for (const [a, b] of [...gaps, [x1, x1] as [number, number]]) {
    if (a > x) walls.push({ x: (x + a) / 2, y: H / 2, z, w: a - x, h: H, d: T, c, solid: true })
    if (b > a) walls.push({ x: (a + b) / 2, y: H - 0.35, z, w: b - a, h: 0.7, d: T, c })
    x = b
  }
}
function wallZ(x: number, z0: number, z1: number, c = WALL) {
  walls.push({ x, y: H / 2, z: (z0 + z1) / 2, w: T, h: H, d: z1 - z0, c, solid: true })
}
export const DOORS = { soc: [7.6, 9.0], server: [13.3, 14.7], ceo: [20.8, 22.2] } as const
wallX(D, 0, W)
wallZ(0, 0, D)
wallZ(W, 0, D)
wallZ(10, CORR1, D)
wallZ(18, CORR1, D)
wallZ(25, CORR1, D)
// Açıq ofislə dəhliz arasında iki geniş keçid
wallX(CORR0, 0, 25, [[3, 5.4], [9.6, 12], [18.5, 21]])
// SOC: şüşə arakəsmə (alt hissə divar)
walls.push({ x: 3.8, y: 0.45, z: CORR1, w: 7.6, h: 0.9, d: T, c: '#4e626b', solid: true })
walls.push({ x: 3.8, y: H - 0.2, z: CORR1, w: 7.6, h: 0.4, d: T, c: '#4e626b' })
walls.push({ x: 8.3, y: H - 0.35, z: CORR1, w: 1.4, h: 0.7, d: T, c: '#4e626b' })
walls.push({ x: 9.5, y: H / 2, z: CORR1, w: 1, h: H, d: T, c: '#4e626b', solid: true })
wallX(CORR1, 10, 25, [[DOORS.server[0], DOORS.server[1]], [DOORS.ceo[0], DOORS.ceo[1]]])
// Pəncərə altı və üstü (şimal divarı)
walls.push({ x: W / 2, y: 0.4, z: 0, w: W, h: 0.8, d: T, c: WALL, solid: true })
walls.push({ x: W / 2, y: H - 0.2, z: 0, w: W, h: 0.4, d: T, c: WALL })
for (let i = 0; i <= 10; i++) walls.push({ x: i * 3.2, y: H / 2, z: 0.02, w: 0.16, h: H, d: 0.18, c: WALL })
export const GLASS: Box[] = [{ x: 3.8, y: 1.7, z: CORR1, w: 7.6, h: 1.6, d: 0.03, c: '#bfe0e6' }]

/** Masa: mərkəz və baxış istiqaməti (ry=0: işçi -z tərəfə baxır) */
export interface Desk { x: number; z: number; ry: number }
export const DESKS: Desk[] = []
for (const cz of [3.4, 8.3])
  for (const cx of [5.5, 16, 26.5])
    for (const side of [1, -1])
      for (const i of [-1, 0, 1]) DESKS.push({ x: cx + i * 1.65, z: cz + side * 0.42, ry: side === 1 ? 0 : Math.PI })

export const SOC_DESK = { x: 3.2, z: 17.5 }
export const RACKS = [
  { x: 11.3, z: 18.2, ids: ['FW-01', 'SW-01'] },
  { x: 12.6, z: 18.2, ids: ['DC-01', 'MAIL-01'] },
  { x: 13.9, z: 18.2, ids: ['FILE-01', 'DB-01'] },
  { x: 15.2, z: 18.2, ids: ['WMS-01', 'WEB-01'] },
  { x: 16.7, z: 18.2, ids: ['BKP-01'] },
] as const

const furn: Box[] = []
const WOOD = '#c8a67c', DARK = '#39444a', LEG = '#7b8589'
for (const d of DESKS) {
  const f = d.ry === 0 ? 1 : -1
  furn.push({ x: d.x, y: 0.73, z: d.z, w: 1.55, h: 0.05, d: 0.78, c: WOOD })
  furn.push({ x: d.x - 0.72, y: 0.36, z: d.z, w: 0.05, h: 0.72, d: 0.7, c: LEG })
  furn.push({ x: d.x + 0.72, y: 0.36, z: d.z, w: 0.05, h: 0.72, d: 0.7, c: LEG })
  furn.push({ x: d.x, y: 1.13, z: d.z - f * 0.22, w: 0.62, h: 0.38, d: 0.035, c: DARK }) // monitor
  furn.push({ x: d.x, y: 0.85, z: d.z - f * 0.24, w: 0.06, h: 0.2, d: 0.04, c: DARK })
  furn.push({ x: d.x, y: 0.765, z: d.z + f * 0.12, w: 0.42, h: 0.02, d: 0.14, c: '#d8dcdc' }) // klaviatura
  furn.push({ x: d.x + 0.58, y: 0.79, z: d.z + f * 0.05, w: 0.16, h: 0.06, d: 0.2, c: '#2e3639' }) // telefon
  furn.push({ x: d.x - 0.55, y: 0.24, z: d.z - f * 0.1, w: 0.2, h: 0.44, d: 0.42, c: DARK }) // sistem bloku
  furn.push({ x: d.x, y: 0.47, z: d.z + f * 0.78, w: 0.5, h: 0.08, d: 0.48, c: '#4a6572' }) // stul
  furn.push({ x: d.x, y: 0.8, z: d.z + f * 1.02, w: 0.46, h: 0.55, d: 0.06, c: '#4a6572' })
  furn.push({ x: d.x, y: 0.22, z: d.z + f * 0.78, w: 0.08, h: 0.44, d: 0.08, c: LEG })
}
for (const cz of [3.4, 8.3])
  for (const cx of [5.5, 16, 26.5]) furn.push({ x: cx, y: 0.95, z: cz, w: 4.9, h: 0.42, d: 0.03, c: '#9fb3b0' })
// SOC masası: ekranlar qərb divarına baxır
furn.push({ x: SOC_DESK.x, y: 0.74, z: SOC_DESK.z, w: 0.9, h: 0.06, d: 2.6, c: '#a98a63' })
for (const s of [-1.2, 1.2]) furn.push({ x: SOC_DESK.x, y: 0.36, z: SOC_DESK.z + s, w: 0.8, h: 0.72, d: 0.06, c: DARK })
for (const s of [-0.4, 0.4]) {
  furn.push({ x: SOC_DESK.x - 0.2, y: 1.18, z: SOC_DESK.z + s, w: 0.04, h: 0.46, d: 0.76, c: DARK })
  furn.push({ x: SOC_DESK.x - 0.23, y: 0.88, z: SOC_DESK.z + s, w: 0.04, h: 0.24, d: 0.08, c: DARK })
}
furn.push({ x: SOC_DESK.x + 0.12, y: 0.78, z: SOC_DESK.z, w: 0.16, h: 0.02, d: 0.44, c: '#d8dcdc' })
furn.push({ x: SOC_DESK.x + 0.1, y: 0.82, z: SOC_DESK.z - 1.05, w: 0.24, h: 0.08, d: 0.2, c: '#2e3639' }) // telefon
furn.push({ x: SOC_DESK.x + 0.12, y: 0.8, z: SOC_DESK.z + 1.02, w: 0.32, h: 0.07, d: 0.26, c: '#b3532f' }) // təlimat qovluğu
furn.push({ x: SOC_DESK.x + 0.95, y: 0.48, z: SOC_DESK.z, w: 0.52, h: 0.09, d: 0.52, c: '#2f4a55' })
furn.push({ x: SOC_DESK.x + 1.2, y: 0.85, z: SOC_DESK.z, w: 0.07, h: 0.62, d: 0.5, c: '#2f4a55' })
furn.push({ x: SOC_DESK.x + 0.95, y: 0.22, z: SOC_DESK.z, w: 0.09, h: 0.44, d: 0.09, c: LEG })
// Rauf bəyin masası
furn.push({ x: 8.9, y: 0.74, z: 18.9, w: 0.8, h: 0.06, d: 1.7, c: '#a98a63' }, { x: 8.9, y: 0.36, z: 18.9, w: 0.6, h: 0.72, d: 1.4, c: DARK }, { x: 9.1, y: 1.1, z: 18.9, w: 0.04, h: 0.4, d: 0.65, c: DARK })
furn.push({ x: 0.35, y: 0.55, z: 20, w: 0.5, h: 1.1, d: 0.7, c: '#77858a' })
for (const r of RACKS) furn.push({ x: r.x, y: 1.05, z: r.z, w: 0.9, h: 2.1, d: 1, c: '#2b3337' })
furn.push({ x: 14, y: 2.45, z: 18.2, w: 6.6, h: 0.08, d: 0.3, c: '#8b979b' }) // kabel novu
// Rəhbər
furn.push({ x: 21.5, y: 0.75, z: 18.2, w: 2.1, h: 0.07, d: 0.95, c: '#6d4c33' }, { x: 21.5, y: 0.36, z: 18.5, w: 1.9, h: 0.72, d: 0.06, c: '#5c3f2a' }, { x: 21.9, y: 1.0, z: 18.1, w: 0.5, h: 0.32, d: 0.03, c: DARK })
furn.push({ x: 20.8, y: 0.45, z: 16.9, w: 0.55, h: 0.1, d: 0.55, c: '#94674a' }, { x: 22.2, y: 0.45, z: 16.9, w: 0.55, h: 0.1, d: 0.55, c: '#94674a' })
furn.push({ x: 18.35, y: 0.95, z: 18.5, w: 0.4, h: 1.9, d: 2.4, c: '#6d4c33' })
// Qəbul
furn.push({ x: 29, y: 0.55, z: 17.4, w: 2.8, h: 1.1, d: 0.6, c: '#46616b' }, { x: 29, y: 1.13, z: 17.4, w: 3, h: 0.06, d: 0.75, c: WOOD })
furn.push({ x: 26, y: 0.4, z: 19.7, w: 1.6, h: 0.35, d: 0.7, c: '#4a6572' }, { x: 26, y: 0.75, z: 20.1, w: 1.6, h: 0.6, d: 0.16, c: '#4a6572' })
furn.push({ x: 31.85, y: 1.15, z: 15, w: 0.08, h: 2.3, d: 2.2, c: '#89b2bd' }) // giriş qapısı
furn.push({ x: 31.8, y: 1.25, z: 13.6, w: 0.08, h: 0.24, d: 0.16, c: '#263238' }) // kart oxuyucusu
furn.push({ x: 15, y: 1.25, z: CORR1 - 0.1, w: 0.14, h: 0.22, d: 0.06, c: '#263238' })
export const STATIC_BOXES: Box[] = [...walls, ...furn]

export interface Rect { x0: number; x1: number; z0: number; z1: number }
const rect = (x: number, z: number, w: number, d: number): Rect => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 })
export const PLANTS: [number, number][] = [[0.7, 0.8], [10.7, 0.8], [21.3, 0.8], [31.3, 0.8], [0.7, 11.3], [31.3, 11.3], [24.5, 15.1], [25.6, 14.9], [31.3, 20], [9.4, 15.2]]
export const COLLIDERS: Rect[] = [
  ...walls.filter((b) => b.solid).map((b) => rect(b.x, b.z, b.w, b.d)),
  ...[3.4, 8.3].flatMap((cz) => [5.5, 16, 26.5].map((cx) => rect(cx, cz, 4.95, 1.64))),
  rect(SOC_DESK.x, SOC_DESK.z, 0.9, 2.6), rect(8.9, 18.9, 0.8, 1.7), rect(0.35, 20, 0.5, 0.7),
  rect(14, 18.2, 6.4, 1), rect(21.5, 18.2, 2.1, 0.95), rect(18.35, 18.5, 0.4, 2.4), rect(20.8, 16.9, 0.5, 0.5), rect(22.2, 16.9, 0.5, 0.5),
  rect(29, 17.4, 3, 0.75), rect(26, 19.8, 1.6, 0.9),
  ...PLANTS.map(([x, z]) => rect(x, z, 0.4, 0.4)),
]
export const SERVER_DOOR: Rect = rect(14, CORR1, 1.4, 0.2)

/** Dairəvi oyunçunu divarlardan itələyir; künclərdə ilişmir */
export function collide(x: number, z: number, doorOpen: boolean, r = 0.28): [number, number] {
  for (let pass = 0; pass < 2; pass++)
    for (const b of doorOpen ? COLLIDERS : [...COLLIDERS, SERVER_DOOR]) {
      const cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1))
      const dx = x - cx, dz = z - cz
      const d2 = dx * dx + dz * dz
      if (d2 >= r * r) continue
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2)
        x = cx + (dx / d) * r
        z = cz + (dz / d) * r
      } else {
        const o = [x - b.x0, b.x1 - x, z - b.z0, b.z1 - z]
        const m = o.indexOf(Math.min(...o))
        if (m === 0) x = b.x0 - r
        else if (m === 1) x = b.x1 + r
        else if (m === 2) z = b.z0 - r
        else z = b.z1 + r
      }
    }
  return [Math.max(0.35, Math.min(W - 0.35, x)), Math.max(0.35, Math.min(D - 0.35, z))]
}
