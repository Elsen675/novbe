/** Ofis planı metrlə. x: qərb → şərq, z: şimal → cənub. */
export const W = 32
export const D = 20.5
export const H = 2.9
export const CORR0 = 12
export const CORR1 = 14.5

export interface Box { x: number; y: number; z: number; w: number; h: number; d: number; c: string; solid?: boolean; m?: 'wood' }

export const ROOMS: { id: string; name: string; x0: number; x1: number; z0: number; z1: number; spawn: [number, number, number] }[] = [
  { id: 'open', name: 'Açıq ofis', x0: 0, x1: W, z0: 0, z1: CORR0, spawn: [10.8, 11, 0] },
  { id: 'corridor', name: 'Dəhliz', x0: 0, x1: 25, z0: CORR0, z1: CORR1, spawn: [12, 13.2, 0] },
  { id: 'soc', name: 'SOC otağı', x0: 0, x1: 10, z0: CORR1, z1: D, spawn: [6.6, 17.2, Math.PI / 2] },
  { id: 'server', name: 'Server otağı', x0: 10, x1: 18, z0: CORR1, z1: D, spawn: [14, 16, Math.PI] },
  { id: 'ceo', name: 'Rəhbər otağı', x0: 18, x1: 25, z0: CORR1, z1: D, spawn: [21.5, 16.2, Math.PI] },
  { id: 'reception', name: 'Qəbul', x0: 25, x1: W, z0: CORR0, z1: D, spawn: [27, 14.2, Math.PI * 1.2] },
]
export function roomAt(x: number, z: number): string {
  return ROOMS.find((r) => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1)?.id ?? 'corridor'
}

/** Hansı otaqdan hansılar görünə bilər: görünməyən otaq çəkilmir */
const SEES: Record<string, string[]> = {
  open: ['open', 'corridor', 'reception', 'soc', 'ceo'], corridor: ['open', 'corridor', 'reception', 'soc', 'ceo'], soc: ['soc', 'corridor', 'open', 'reception'],
  server: ['server'], ceo: ['ceo', 'corridor', 'open', 'reception'], reception: ['reception', 'corridor', 'open', 'soc'],
}
export function seen(from: string, target: string, serverDoor: boolean): boolean {
  if (serverDoor && (from === 'server' || target === 'server')) return from === target || ['server', 'corridor', 'open', 'reception'].includes(from === 'server' ? target : from)
  return SEES[from]!.includes(target)
}

const WALL = '#ece8de'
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
wallZ(0, 0, CORR1, '#c4d3cf')
wallZ(0, CORR1, D, '#35505b')
wallZ(W, 0, D, '#e3d5bd')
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

/** Obyektin yeri və dönüşü */
export interface Put { x: number; y: number; z: number; ry: number }
export const SOC_CHAIR: Put = { x: SOC_DESK.x + 0.95, y: 0, z: SOC_DESK.z, ry: Math.PI / 2 }
/** Süpürgəlik, qapı və pəncərə çərçivələri */
const trim: Box[] = []
export const WALLS = walls
export const TRIM = trim
for (const b of walls) if (b.solid && b.y - b.h / 2 < 0.01) trim.push({ x: b.x, y: 0.05, z: b.z, w: b.w + 0.03, h: 0.1, d: b.d + 0.03, c: '#74838a' })
for (const [a, b] of Object.values(DOORS)) {
  for (const x of [a - 0.02, b + 0.02]) trim.push({ x, y: 1.1, z: CORR1, w: 0.09, h: 2.2, d: 0.2, c: '#3a474d' })
  trim.push({ x: (a + b) / 2, y: 2.2, z: CORR1, w: b - a + 0.13, h: 0.08, d: 0.2, c: '#3a474d' })
}
for (const [a, b] of [[3, 5.4], [9.6, 12], [18.5, 21]] as const) for (const x of [a, b]) trim.push({ x, y: 1.1, z: CORR0, w: 0.06, h: 2.2, d: 0.18, c: '#c8a67c', m: 'wood' })
for (let i = 0; i <= 5; i++) trim.push({ x: 0.03 + i * 1.514, y: 1.7, z: CORR1, w: 0.045, h: 1.6, d: 0.07, c: '#2b373c' })
trim.push({ x: W / 2, y: 0.82, z: 0.12, w: W, h: 0.045, d: 0.32, c: '#efece3' }) // pəncərə altlığı
for (let i = 0; i < 10; i++) {
  const x = 1.6 + i * 3.2
  trim.push({ x, y: 1.65, z: 0, w: 0.04, h: 1.7, d: 0.06, c: '#4b585e' }, { x, y: 0.87, z: 0, w: 3.05, h: 0.05, d: 0.07, c: '#4b585e' }, { x, y: 2.47, z: 0, w: 3.05, h: 0.05, d: 0.07, c: '#4b585e' })
  trim.push({ x, y: 2.44 - (i % 3) * 0.08, z: 0.13, w: 2.98, h: 0.14 + (i % 3) * 0.12, d: 0.02, c: '#f4efe2' }) // pərdə
}
trim.push({ x: W / 2, y: H + 0.12, z: D / 2, w: W + 1, h: 0.2, d: D + 1, c: '#ffffff' }) // dam: gün işığı yalnız pəncərədən girir

export const LAMPS: { x: number; z: number; w: number; d: number }[] = [
  ...[3, 8.5, 14, 19.5, 25, 29.5].flatMap((x) => [2.2, 5.8, 9.6].map((z) => ({ x, z, w: 1.8, d: 0.35 }))),
  ...[4, 11, 18, 23.5].map((x) => ({ x, z: 13.2, w: 1.6, d: 0.2 })),
  ...([[3, 17.5], [7.3, 17.5], [14, 16.2], [14, 19.6], [21.5, 17.5], [28.5, 15.2], [28.5, 18.6]] as const).map(([x, z]) => ({ x, z, w: 1.4, d: 0.35 })),
]

export interface Rect { x0: number; x1: number; z0: number; z1: number }
const rect = (x: number, z: number, w: number, d: number): Rect => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 })
export const PLANTS: [number, number][] = [[0.7, 0.8], [10.7, 0.8], [21.3, 0.8], [31.3, 0.8], [0.7, 11.3], [31.3, 11.3], [24.5, 15.1], [25.6, 14.9], [31.3, 20], [9.4, 15.2]]
export const COLLIDERS: Rect[] = [
  ...walls.filter((b) => b.solid).map((b) => rect(b.x, b.z, b.w, b.d)),
  ...[3.4, 8.3].flatMap((cz) => [5.5, 16, 26.5].map((cx) => rect(cx, cz, 4.95, 1.64))),
  rect(SOC_DESK.x, SOC_DESK.z, 0.9, 2.6), rect(8.9, 18.9, 0.8, 1.7), rect(0.35, 20, 0.5, 0.7),
  rect(14, 18.2, 6.4, 1), rect(21.5, 18.2, 2.1, 0.95), rect(18.35, 18.5, 0.4, 2.4), rect(20.8, 16.9, 0.5, 0.5), rect(22.2, 16.9, 0.5, 0.5),
  rect(29, 17.4, 3, 0.75), rect(26.4, 19.85, 1.8, 0.85), rect(26.4, 18.4, 0.9, 0.5), rect(10.32, 15.9, 0.5, 1.1),
  rect(7.5, 11.62, 0.75, 0.6), rect(13.3, 11.7, 0.34, 0.34), rect(16, 11.72, 3.4, 0.36), rect(16.7, 14.18, 1.7, 0.4),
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
