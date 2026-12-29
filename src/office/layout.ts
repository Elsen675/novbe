/** Ofis planı metrlə. x: qərb → şərq, z: şimal → cənub. */
export const W = 32
export const D = 20.5
export const H = 2.9
export const CORR0 = 12
export const CORR1 = 14.5

export interface Box { x: number; y: number; z: number; w: number; h: number; d: number; c: string; solid?: boolean; m?: 'wood' }

export const ROOMS: { id: string; name: string; x0: number; x1: number; z0: number; z1: number; floor: string; spawn: [number, number, number] }[] = [
  { id: 'open', name: 'Açıq ofis', x0: 0, x1: W, z0: 0, z1: CORR0, floor: '#93a7ac', spawn: [10.8, 11, 0] },
  { id: 'corridor', name: 'Dəhliz', x0: 0, x1: 25, z0: CORR0, z1: CORR1, floor: '#ddd5c6', spawn: [12, 13.2, 0] },
  { id: 'soc', name: 'SOC otağı', x0: 0, x1: 10, z0: CORR1, z1: D, floor: '#6b818b', spawn: [6.6, 17.2, Math.PI / 2] },
  { id: 'server', name: 'Server otağı', x0: 10, x1: 18, z0: CORR1, z1: D, floor: '#c3cbcd', spawn: [14, 16, Math.PI] },
  { id: 'ceo', name: 'Rəhbər otağı', x0: 18, x1: 25, z0: CORR1, z1: D, floor: '#b98d62', spawn: [21.5, 16.2, Math.PI] },
  { id: 'reception', name: 'Qəbul', x0: 25, x1: W, z0: CORR0, z1: D, floor: '#ddd5c6', spawn: [27, 14.2, Math.PI * 1.2] },
]
export function roomAt(x: number, z: number): string {
  return ROOMS.find((r) => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1)?.id ?? 'corridor'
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

const furn: Box[] = []
const WOOD = '#c8a67c', DARK = '#39444a'
/** Modellərlə çəkilən əşyalar (forması models.ts-də) */
export interface Put { x: number; y: number; z: number; ry: number; s?: [number, number, number]; c?: string }
export const CHAIRS: Put[] = []
export const MONITORS: Put[] = []
export const KEYBOARDS: Put[] = []
export const PHONES: Put[] = []
export const MUGS: Put[] = []
const TOP = 0.755
DESKS.forEach((d, n) => {
  const f = d.ry === 0 ? 1 : -1
  const at = (dx: number, dz: number): [number, number] => [d.x + dx * f, d.z + dz * f]
  furn.push({ x: d.x, y: 0.735, z: d.z, w: 1.6, h: 0.04, d: 0.8, c: WOOD, m: 'wood' })
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) furn.push({ x: d.x + s * 0.74, y: 0.36, z: d.z + e * 0.33, w: 0.045, h: 0.72, d: 0.045, c: '#dfe3e2' })
    furn.push({ x: d.x + s * 0.74, y: 0.69, z: d.z, w: 0.045, h: 0.05, d: 0.66, c: '#dfe3e2' })
  }
  const [px, pz] = at(-0.5, -0.02)
  furn.push({ x: px, y: 0.32, z: pz, w: 0.38, h: 0.56, d: 0.5, c: '#e4e7e5' }) // siyirmə
  for (let i = 0; i < 3; i++) furn.push({ x: px, y: 0.17 + i * 0.18, z: pz + f * 0.252, w: 0.14, h: 0.014, d: 0.012, c: '#8b979b' })
  const [cx2, cz2] = at(0.52, -0.16)
  furn.push({ x: cx2, y: 0.24, z: cz2, w: 0.18, h: 0.42, d: 0.4, c: DARK }) // sistem bloku
  MONITORS.push({ x: d.x, y: TOP, z: d.z - f * 0.205, ry: d.ry })
  const [kx, kz] = at(0, 0.14)
  KEYBOARDS.push({ x: kx, y: TOP, z: kz, ry: d.ry })
  PHONES.push({ x: d.x + 0.58, y: TOP, z: d.z + f * 0.05, ry: d.ry })
  CHAIRS.push({ x: d.x, y: 0, z: d.z + f * 0.78, ry: d.ry + ((n * 7) % 5 - 2) * 0.06 })
  if (n % 3 !== 1) { const [x, z] = at(-0.42, 0.1 + (n % 4) * 0.04); MUGS.push({ x, y: TOP, z, ry: n, c: ['#f3efe6', '#c56b4a', '#5c8f94', '#d8a94f'][n % 4]! }) }
  if (n % 2 === 0) { const [x, z] = at(-0.6, -0.12); for (let i = 0; i < 1 + (n % 3); i++) furn.push({ x: x + i * 0.008, y: TOP + 0.012 + i * 0.022, z, w: 0.21, h: 0.02, d: 0.29, c: ['#f6f5f0', '#e9dcc0', '#cfdfe2'][i]! }) }
  if (n % 4 === 1) { const [x, z] = at(-0.62, -0.25); furn.push({ x, y: TOP + 0.09, z, w: 0.15, h: 0.18, d: 0.02, c: '#6d4c33' }, { x, y: TOP + 0.09, z: z + f * 0.011, w: 0.12, h: 0.15, d: 0.004, c: '#d9e4e0' }) } // foto
})
for (const cz of [3.4, 8.3])
  for (const cx of [5.5, 16, 26.5]) {
    furn.push({ x: cx, y: 0.96, z: cz, w: 4.9, h: 0.4, d: 0.035, c: '#9db8b4' }, { x: cx, y: 1.165, z: cz, w: 4.92, h: 0.015, d: 0.045, c: '#dfe3e2' })
    for (const i of [-1, 0, 1]) for (const k of [0, 1, 2]) furn.push({ x: cx + i * 1.65 - 0.62 + k * 0.1, y: 1.0 + (k % 2) * 0.05, z: cz + (k % 2 ? 0.02 : -0.02), w: 0.075, h: 0.075, d: 0.004, c: ['#f2d16b', '#f0a58a', '#a9d3c0'][(k + i + 3) % 3]! })
    furn.push({ x: cx + 2.75, y: 0.17, z: cz + 0.3, w: 0.26, h: 0.34, d: 0.26, c: '#56646a' }) // zibil qabı
  }
// SOC masası: ekranlar qərb divarına baxır
furn.push({ x: SOC_DESK.x, y: 0.74, z: SOC_DESK.z, w: 0.95, h: 0.055, d: 2.7, c: '#b48b5f', m: 'wood' })
for (const s of [-1.24, 1.24]) furn.push({ x: SOC_DESK.x, y: 0.36, z: SOC_DESK.z + s, w: 0.8, h: 0.71, d: 0.05, c: '#3f4c52' })
furn.push({ x: SOC_DESK.x - 0.36, y: 0.48, z: SOC_DESK.z, w: 0.03, h: 0.4, d: 2.44, c: '#3f4c52' })
for (const s of [-0.4, 0.4]) MONITORS.push({ x: SOC_DESK.x - 0.18, y: 0.768, z: SOC_DESK.z + s, ry: Math.PI / 2, s: [1.2, 1.1, 1.1] })
KEYBOARDS.push({ x: SOC_DESK.x + 0.14, y: 0.768, z: SOC_DESK.z, ry: Math.PI / 2 })
PHONES.push({ x: SOC_DESK.x + 0.1, y: 0.768, z: SOC_DESK.z - 1.05, ry: Math.PI / 2 })
MUGS.push({ x: SOC_DESK.x + 0.2, y: 0.768, z: SOC_DESK.z - 0.55, ry: 2, c: '#d8a94f' })
furn.push({ x: SOC_DESK.x + 0.12, y: 0.8, z: SOC_DESK.z + 1.02, w: 0.32, h: 0.06, d: 0.26, c: '#c25a34' }, { x: SOC_DESK.x + 0.13, y: 0.8, z: SOC_DESK.z + 1.02, w: 0.31, h: 0.045, d: 0.265, c: '#f6f1e4' }) // təlimat qovluğu
export const SOC_CHAIR: Put = { x: SOC_DESK.x + 0.95, y: 0, z: SOC_DESK.z, ry: Math.PI / 2 }
CHAIRS.push({ x: 8.12, y: 0, z: 18.9, ry: -Math.PI / 2 })
// Rauf bəyin masası
furn.push({ x: 8.9, y: 0.74, z: 18.9, w: 0.85, h: 0.055, d: 1.8, c: '#b48b5f', m: 'wood' })
for (const s of [-0.82, 0.82]) furn.push({ x: 8.9, y: 0.36, z: 18.9 + s, w: 0.72, h: 0.71, d: 0.05, c: '#3f4c52' })
MONITORS.push({ x: 9.09, y: 0.768, z: 18.9, ry: -Math.PI / 2 })
KEYBOARDS.push({ x: 8.72, y: 0.768, z: 18.9, ry: -Math.PI / 2 })
MUGS.push({ x: 8.75, y: 0.768, z: 18.35, ry: 1, c: '#5c8f94' })
// SOC: şkaf, qovluqlar, divar xəritəsinin çərçivəsi
furn.push({ x: 0.35, y: 0.55, z: 20, w: 0.5, h: 1.1, d: 0.7, c: '#77858a' })
for (let i = 0; i < 6; i++) furn.push({ x: 0.36, y: 1.26, z: 19.76 + i * 0.09, w: 0.28, h: 0.32, d: 0.075, c: ['#c25a34', '#3f7f8f', '#d8a94f', '#5b6b72', '#3f7f8f', '#c25a34'][i]! })
furn.push({ x: 0.08, y: 1.7, z: SOC_DESK.z, w: 0.05, h: 2.0, d: 3.72, c: '#1c2529' })
// Server otağı
for (const r of RACKS) {
  furn.push({ x: r.x, y: 1.05, z: r.z + 0.03, w: 0.9, h: 2.1, d: 0.94, c: '#3d494f' })
  for (const s of [-1, 1]) furn.push({ x: r.x + s * 0.43, y: 1.05, z: 17.68, w: 0.04, h: 2.1, d: 0.06, c: '#4b585e' })
  furn.push({ x: r.x, y: 2.08, z: 17.68, w: 0.9, h: 0.05, d: 0.06, c: '#4b585e' })
  for (let i = 0; i < 4; i++) furn.push({ x: r.x - 0.12 + i * 0.07, y: 2.27, z: 18.3, w: 0.025, h: 0.36, d: 0.025, c: ['#3f8fb0', '#d8a94f', '#3f8fb0', '#c25a34'][i]! })
}
furn.push({ x: 14, y: 2.45, z: 18.2, w: 6.8, h: 0.05, d: 0.34, c: '#9aa6aa' })
for (let i = 0; i < 4; i++) furn.push({ x: 14, y: 2.49, z: 18.09 + i * 0.07, w: 6.8, h: 0.03, d: 0.03, c: ['#3f8fb0', '#d8a94f', '#3f8fb0', '#c25a34'][i]! })
furn.push({ x: 10.32, y: 1, z: 15.9, w: 0.5, h: 2, d: 1.1, c: '#dde2e2' }) // soyuducu
for (let i = 0; i < 9; i++) furn.push({ x: 10.58, y: 1.1 + i * 0.08, z: 15.9, w: 0.02, h: 0.03, d: 0.9, c: '#8b979b' })
// Rəhbər
furn.push({ x: 21.5, y: 0.75, z: 18.2, w: 2.2, h: 0.06, d: 1, c: '#7d5638', m: 'wood' }, { x: 21.5, y: 0.4, z: 17.95, w: 1.9, h: 0.6, d: 0.04, c: '#69462d', m: 'wood' })
for (const s of [-0.98, 0.98]) furn.push({ x: 21.5 + s, y: 0.36, z: 18.2, w: 0.06, h: 0.72, d: 0.9, c: '#69462d', m: 'wood' })
furn.push({ x: 21.0, y: 0.79, z: 18.15, w: 0.24, h: 0.025, d: 0.32, c: '#f6f5f0' }, { x: 21.5, y: 0.785, z: 18.4, w: 0.6, h: 0.008, d: 0.36, c: '#3a2a20' })
MUGS.push({ x: 21.12, y: 0.78, z: 18.5, ry: 2, c: '#f3efe6' })
// kitab rəfi
furn.push({ x: 18.12, y: 1.05, z: 18.5, w: 0.04, h: 2.1, d: 2.4, c: '#5c3f2a', m: 'wood' })
for (const s of [-1.2, 0, 1.2]) furn.push({ x: 18.33, y: 1.05, z: 18.5 + s, w: 0.42, h: 2.1, d: 0.04, c: '#6d4c33', m: 'wood' })
for (let k = 0; k < 6; k++) furn.push({ x: 18.33, y: 0.03 + k * 0.41, z: 18.5, w: 0.42, h: 0.035, d: 2.4, c: '#6d4c33', m: 'wood' })
for (let k = 0; k < 5; k++) for (const half of [0, 1]) {
  let z = 17.36 + half * 1.2
  const end = z + 0.6 + ((k * 3 + half * 5) % 4) * 0.14
  for (let i = 0; z < end; i++) {
    const w = 0.035 + ((i * 5 + k * 3 + half) % 4) * 0.009, h = 0.23 + ((i * 7 + k) % 5) * 0.022
    furn.push({ x: 18.3, y: 0.05 + k * 0.41 + h / 2, z: z + w / 2, w: 0.24, h, d: w - 0.004, c: ['#8c4a3a', '#33505c', '#c79a4b', '#5b7a68', '#d9d2c2', '#5a4a6b'][(i + k * 2 + half) % 6]! })
    z += w
  }
}
for (let i = 0; i < 21; i++) furn.push({ x: 18.55 + i * 0.31, y: H / 2, z: D - 0.09, w: 0.2, h: H, d: 0.04, c: '#b58555', m: 'wood' }) // taxta reyka
// Qəbul
furn.push({ x: 29, y: 0.52, z: 17.4, w: 2.8, h: 1.04, d: 0.6, c: '#2f5561' }, { x: 29, y: 1.11, z: 17.4, w: 3, h: 0.06, d: 0.78, c: WOOD, m: 'wood' }, { x: 29, y: 0.05, z: 17.4, w: 2.7, h: 0.1, d: 0.5, c: '#1c2529' })
for (let i = 0; i < 14; i++) furn.push({ x: 27.7 + i * 0.2, y: 0.58, z: 17.085, w: 0.1, h: 0.86, d: 0.03, c: WOOD, m: 'wood' })
furn.push({ x: 29, y: 1.5, z: D - 0.09, w: 5, h: 2.5, d: 0.04, c: '#a97f55', m: 'wood' })
MONITORS.push({ x: 29.7, y: 1.14, z: 17.5, ry: 0, s: [0.8, 0.75, 0.8] })
furn.push({ x: 26.4, y: 0.36, z: 18.4, w: 0.9, h: 0.04, d: 0.5, c: WOOD, m: 'wood' }, { x: 26.4, y: 0.17, z: 18.4, w: 0.5, h: 0.34, d: 0.06, c: DARK }, { x: 26.3, y: 0.39, z: 18.4, w: 0.21, h: 0.02, d: 0.29, c: '#5c8f94' }, { x: 26.65, y: 0.39, z: 18.38, w: 0.21, h: 0.015, d: 0.29, c: '#d8a94f' })
furn.push({ x: 31.88, y: 1.15, z: 15, w: 0.05, h: 2.3, d: 2.2, c: '#a9d3dd' }) // giriş qapısı
for (const z of [13.88, 15, 16.12]) furn.push({ x: 31.85, y: 1.15, z, w: 0.1, h: 2.3, d: 0.07, c: '#3a474d' })
furn.push({ x: 31.85, y: 2.33, z: 15, w: 0.1, h: 0.07, d: 2.31, c: '#3a474d' }, { x: 31.8, y: 1.05, z: 14.86, w: 0.05, h: 0.5, d: 0.03, c: '#c9d0d2' }, { x: 31.8, y: 1.05, z: 15.14, w: 0.05, h: 0.5, d: 0.03, c: '#c9d0d2' })
furn.push({ x: 31.8, y: 1.25, z: 13.6, w: 0.08, h: 0.24, d: 0.16, c: '#263238' }) // kart oxuyucusu
furn.push({ x: 15, y: 1.25, z: CORR1 - 0.1, w: 0.14, h: 0.22, d: 0.06, c: '#263238' })
// Açıq ofis və dəhliz: printer, su, alçaq rəf, skamya
furn.push({ x: 7.5, y: 0.5, z: 11.62, w: 0.75, h: 1, d: 0.6, c: '#d5dada' }, { x: 7.5, y: 1.08, z: 11.62, w: 0.68, h: 0.16, d: 0.54, c: '#4b585e' }, { x: 7.5, y: 0.7, z: 11.31, w: 0.55, h: 0.03, d: 0.04, c: '#4b585e' }, { x: 7.68, y: 1.17, z: 11.4, w: 0.2, h: 0.02, d: 0.12, c: '#9fc0bd' })
furn.push({ x: 13.3, y: 0.5, z: 11.7, w: 0.34, h: 1, d: 0.34, c: '#e8ecec' }, { x: 13.3, y: 0.78, z: 11.52, w: 0.2, h: 0.22, d: 0.02, c: '#5b6b72' })
furn.push({ x: 16, y: 0.4, z: 11.72, w: 3.4, h: 0.8, d: 0.36, c: '#e4e7e5' }, { x: 16, y: 0.815, z: 11.72, w: 3.46, h: 0.03, d: 0.4, c: WOOD, m: 'wood' })
for (let i = 0; i < 4; i++) furn.push({ x: 14.75 + i * 0.84, y: 0.42, z: 11.535, w: 0.78, h: 0.68, d: 0.015, c: ['#9db8b4', '#f0ede4', '#9db8b4', '#d8b98c'][i]! })
for (let i = 0; i < 9; i++) furn.push({ x: 16.6 + i * 0.075, y: 0.96, z: 11.74, w: 0.065, h: 0.27, d: 0.2, c: ['#c25a34', '#3f7f8f', '#d8a94f', '#5b6b72'][i % 4]! })
furn.push({ x: 16.7, y: 0.44, z: 14.18, w: 1.7, h: 0.06, d: 0.4, c: WOOD, m: 'wood' }, { x: 16.05, y: 0.21, z: 14.18, w: 0.05, h: 0.42, d: 0.34, c: DARK }, { x: 17.35, y: 0.21, z: 14.18, w: 0.05, h: 0.42, d: 0.34, c: DARK })
export const FLOOR_BOXES: Box[] = [ // xalçalar
  { x: 21.5, y: 0.008, z: 17.5, w: 4.2, h: 0.016, d: 3.6, c: '#59707a' }, { x: 21.5, y: 0.012, z: 17.5, w: 3.9, h: 0.016, d: 3.3, c: '#c9b99a' }, { x: 21.5, y: 0.016, z: 17.5, w: 3.6, h: 0.016, d: 3.0, c: '#6d8791' },
  { x: 26.8, y: 0.01, z: 18.6, w: 2.4, h: 0.016, d: 2.6, c: '#c9b99a' }, { x: 30.9, y: 0.01, z: 15, w: 1.4, h: 0.016, d: 2.2, c: '#4b585e' },
]

/** Süpürgəlik, qapı və pəncərə çərçivələri */
const trim: Box[] = []
for (const b of walls) if (b.solid && b.y - b.h / 2 < 0.01) trim.push({ x: b.x, y: 0.05, z: b.z, w: b.w + 0.03, h: 0.1, d: b.d + 0.03, c: '#74838a' })
for (const [a, b] of Object.values(DOORS)) {
  for (const x of [a - 0.02, b + 0.02]) trim.push({ x, y: 1.1, z: CORR1, w: 0.09, h: 2.2, d: 0.2, c: '#3a474d' })
  trim.push({ x: (a + b) / 2, y: 2.2, z: CORR1, w: b - a + 0.13, h: 0.08, d: 0.2, c: '#3a474d' })
}
trim.push({ x: 23.0, y: 1.08, z: CORR1 + 0.13, w: 1.38, h: 2.14, d: 0.05, c: '#7d5638', m: 'wood' }, { x: 23.55, y: 1.05, z: CORR1 + 0.18, w: 0.14, h: 0.025, d: 0.04, c: '#c9d0d2' }) // rəhbərin açıq qapısı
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
export const STATIC_BOXES: Box[] = [...walls, ...furn, ...trim]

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
