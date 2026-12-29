import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type V3 = [number, number, number]
const col = new THREE.Color()
/** Hissəni yerinə qoyur və rəngini təpələrə yazır: bütün əşya bir çəkim olur */
function part(g: THREE.BufferGeometry, c: string, p: V3, r: V3 = [0, 0, 0]): THREE.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g
  n.deleteAttribute('uv')
  n.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)))
  col.set(c)
  const count = n.getAttribute('position').count
  n.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).map((_, i) => [col.r, col.g, col.b][i % 3]!), 3))
  return n
}
let seg = 1
const round = (w: number, h: number, d: number, r: number, c: string, p: V3, rot?: V3) => part(new RoundedBoxGeometry(w, h, d, seg, r), c, p, rot)
const bx = (w: number, h: number, d: number, c: string, p: V3, rot?: V3) => part(new THREE.BoxGeometry(w, h, d), c, p, rot)
const cy = (a: number, b: number, h: number, c: string, p: V3, n = 12, rot?: V3) => part(new THREE.CylinderGeometry(a, b, h, n), c, p, rot)
const merge = (l: THREE.BufferGeometry[]) => mergeGeometries(l)!

const METAL = '#8d979b', BLACK = '#262d31'
/** Ofis stulu: önü -z tərəfə */
export function chairGeo(fabric: string, tall = false): THREE.BufferGeometry {
  const l = [
    round(0.5, 0.09, 0.48, 0.035, fabric, [0, 0.48, 0]),
    round(0.45, tall ? 0.72 : 0.5, 0.07, 0.03, fabric, [0, tall ? 0.95 : 0.84, 0.25], [0.12, 0, 0]),
    bx(0.06, 0.3, 0.025, BLACK, [0, 0.58, 0.27]),
    cy(0.028, 0.028, 0.3, METAL, [0, 0.3, 0], 8),
    cy(0.06, 0.07, 0.05, BLACK, [0, 0.15, 0], 10),
  ]
  for (const s of [-1, 1]) l.push(round(0.05, 0.03, 0.26, 0.012, BLACK, [s * 0.27, 0.69, 0.02]), bx(0.03, 0.2, 0.04, BLACK, [s * 0.265, 0.585, 0.06]))
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    l.push(bx(0.26, 0.03, 0.045, BLACK, [Math.cos(a) * 0.14, 0.11, Math.sin(a) * 0.14], [0, -a, 0]))
    l.push(cy(0.035, 0.035, 0.04, '#171b1d', [Math.cos(a) * 0.26, 0.036, Math.sin(a) * 0.26], 7, [Math.PI / 2, 0, a]))
  }
  return merge(l)
}
/** Monitor: mənbə masanın üstü, ekran +z tərəfə, ekranın mərkəzi y=0.375 */
export function monitorGeo(): THREE.BufferGeometry {
  return merge([
    round(0.63, 0.39, 0.028, 0.012, '#20272b', [0, 0.375, -0.017]),
    round(0.36, 0.22, 0.04, 0.018, '#2c3438', [0, 0.36, -0.045]),
    bx(0.05, 0.3, 0.018, METAL, [0, 0.17, -0.062]),
    round(0.24, 0.014, 0.17, 0.006, METAL, [0, 0.008, -0.03]),
  ])
}
export function keyboardGeo(): THREE.BufferGeometry {
  const l = [round(0.43, 0.018, 0.14, 0.007, '#d5d9d9', [0, 0.01, 0]), round(0.06, 0.028, 0.1, 0.012, '#d5d9d9', [0.31, 0.014, 0.01])]
  for (let r = 0; r < 4; r++) l.push(bx(0.4, 0.008, 0.024, '#f4f6f6', [0, 0.021, -0.048 + r * 0.031]))
  return merge(l)
}
export function phoneGeo(): THREE.BufferGeometry {
  return merge([
    round(0.17, 0.05, 0.2, 0.015, '#2b3236', [0, 0.035, 0], [0.16, 0, 0]),
    round(0.05, 0.035, 0.2, 0.014, '#1a1f22', [-0.055, 0.075, 0], [0.16, 0, 0]),
    bx(0.075, 0.006, 0.05, '#9fc0bd', [0.035, 0.069, -0.045], [0.16, 0, 0]),
    bx(0.075, 0.006, 0.07, '#5a656a', [0.035, 0.057, 0.035], [0.16, 0, 0]),
  ])
}
export function mugGeo(): THREE.BufferGeometry {
  return merge([
    cy(0.04, 0.036, 0.095, '#ffffff', [0, 0.048, 0], 14), cy(0.034, 0.034, 0.004, '#4a2f20', [0, 0.095, 0], 12),
    part(new THREE.TorusGeometry(0.028, 0.007, 5, 10), '#ffffff', [0.045, 0.05, 0]),
  ])
}
export function sofaGeo(): THREE.BufferGeometry {
  seg = 3 // tək əşya, ona görə daha hamar
  const a = '#4d6b78', b = '#5b7c8a'
  return merge([
    round(1.7, 0.24, 0.78, 0.05, a, [0, 0.24, 0]), round(1.7, 0.5, 0.2, 0.07, a, [0, 0.58, 0.32], [0.1, 0, 0]),
    round(0.16, 0.46, 0.78, 0.06, a, [-0.83, 0.36, 0]), round(0.16, 0.46, 0.78, 0.06, a, [0.83, 0.36, 0]),
    round(0.72, 0.13, 0.62, 0.045, b, [-0.37, 0.41, -0.05]), round(0.72, 0.13, 0.62, 0.045, b, [0.37, 0.41, -0.05]),
    round(0.34, 0.3, 0.12, 0.05, '#d19a4e', [-0.55, 0.6, 0.12], [0.3, 0.2, 0.1]),
    ...[-0.72, 0.72].flatMap((x) => [-0.3, 0.3].map((z) => cy(0.02, 0.015, 0.13, '#6d4c33', [x, 0.065, z], 8))),
  ])
}
export function armchairGeo(): THREE.BufferGeometry {
  seg = 3
  const c = '#9a6a48'
  return merge([
    round(0.62, 0.16, 0.58, 0.05, c, [0, 0.4, 0]), round(0.6, 0.5, 0.13, 0.05, c, [0, 0.7, 0.26], [0.15, 0, 0]),
    ...[-1, 1].flatMap((s) => [round(0.09, 0.26, 0.56, 0.035, c, [s * 0.31, 0.52, 0]), cy(0.018, 0.013, 0.33, '#3b2a1e', [s * 0.24, 0.165, -0.2], 8), cy(0.018, 0.013, 0.33, '#3b2a1e', [s * 0.24, 0.165, 0.2], 8)]),
  ])
}
export function laptopGeo(): THREE.BufferGeometry {
  seg = 1
  return merge([round(0.36, 0.016, 0.25, 0.006, '#aab2b5', [0, 0.008, 0]), bx(0.3, 0.003, 0.11, '#30383c', [0, 0.018, 0]), round(0.36, 0.24, 0.012, 0.005, '#aab2b5', [0, 0.13, -0.15], [-0.28, 0, 0])])
}
export function deskLampGeo(): THREE.BufferGeometry {
  return merge([cy(0.075, 0.085, 0.02, BLACK, [0, 0.01, 0], 14), cy(0.009, 0.009, 0.36, METAL, [0.05, 0.18, 0], 6, [0, 0, -0.28]), cy(0.009, 0.009, 0.28, METAL, [0.0, 0.42, 0], 6, [0, 0, 1.0]), cy(0.03, 0.075, 0.09, '#d19a4e', [-0.13, 0.47, 0], 14, [0, 0, -0.3])])
}
/** Dibçək + əyilən yarpaqlar */
export function plantGeo(): THREE.BufferGeometry {
  const l = [cy(0.21, 0.155, 0.4, '#e4ddd0', [0, 0.2, 0], 18), cy(0.19, 0.19, 0.02, '#4a382b', [0, 0.385, 0], 16)]
  for (let i = 0; i < 15; i++) {
    const inner = i > 9, len = inner ? 0.95 : 0.8 + (i % 3) * 0.1, lean = inner ? 0.18 : 0.42 + (i % 2) * 0.12
    const g = new THREE.PlaneGeometry(1, 1, 2, 7)
    const p = g.getAttribute('position')
    for (let v = 0; v < p.count; v++) {
      const t = p.getY(v) + 0.5, sx = p.getX(v)
      p.setXYZ(v, sx * 0.15 * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92)) , t * len * (1 - 0.32 * t * lean * 1.6), t * t * lean + Math.abs(sx) * 0.05)
    }
    g.computeVertexNormals()
    l.push(part(g, ['#4f8058', '#3f6d4b', '#659668'][i % 3]!, [0, 0.38, 0], [0, i * 2.4, 0]))
  }
  return merge(l)
}

/** İnsan hissələri: hər forma ayrıca InstancedMesh-dir */
export const BODY = {
  torso: new THREE.LatheGeometry([[0.001, 0], [0.15, 0], [0.163, 0.07], [0.152, 0.2], [0.17, 0.34], [0.182, 0.43], [0.165, 0.5], [0.1, 0.548], [0.056, 0.57], [0.001, 0.572]].map(([x, y]) => new THREE.Vector2(x, y)), 12),
  head: new THREE.SphereGeometry(0.5, 14, 10),
  hair: new THREE.SphereGeometry(0.5, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.53),
  limb: new THREE.CapsuleGeometry(0.5, 1, 2, 7),
  dot: new THREE.SphereGeometry(0.5, 7, 5),
}
