import * as THREE from 'three'
import { CHAIRS, D, H, LAMPS, roomAt, STATIC_BOXES, W } from './layout'

/**
 * Yumşaq kölgə və lampa işığı bir dəfə hesablanıb yuxarıdan baxılan teksturaya yazılır:
 * R = divara yaxınlıq, G = əşyanın altı və ətrafı, B = tavan lampalarının işığı.
 * Beləcə zəif videokartda da künclər və mebelin altı yumşaq qaralır, əlavə çəkim olmur.
 */
const PPM = 24
let baked: THREE.DataTexture | null = null
function blur(a: Float32Array, w: number, h: number, r: number) {
  const tmp = new Float32Array(a.length)
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) {
      let s = 0
      for (let x = -r; x <= r; x++) s += a[y * w + Math.max(0, Math.min(w - 1, x))]!
      for (let x = 0; x < w; x++) { tmp[y * w + x] = s / (2 * r + 1); s += a[y * w + Math.min(w - 1, x + r + 1)]! - a[y * w + Math.max(0, x - r)]! }
    }
    for (let x = 0; x < w; x++) {
      let s = 0
      for (let y = -r; y <= r; y++) s += tmp[Math.max(0, Math.min(h - 1, y)) * w + x]!
      for (let y = 0; y < h; y++) { a[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(h - 1, y + r + 1) * w + x]! - tmp[Math.max(0, y - r) * w + x]! }
    }
  }
}
function bake(): THREE.DataTexture {
  if (baked) return baked
  const w = Math.round(W * PPM), h = Math.round(D * PPM)
  const wall = new Float32Array(w * h), furn = new Float32Array(w * h), lamp = new Float32Array(w * h)
  const put = (a: Float32Array, x: number, z: number, bw: number, bd: number, v: number) => {
    for (let j = Math.max(0, Math.floor((z - bd / 2) * PPM)); j < Math.min(h, (z + bd / 2) * PPM); j++)
      for (let i = Math.max(0, Math.floor((x - bw / 2) * PPM)); i < Math.min(w, (x + bw / 2) * PPM); i++) a[j * w + i] = Math.max(a[j * w + i]!, v)
  }
  for (const b of STATIC_BOXES) {
    const low = b.y - b.h / 2
    if (b.solid) put(wall, b.x, b.z, b.w, b.d, 1)
    else if (low < 1) put(furn, b.x, b.z, b.w, b.d, low < 0.12 ? 1 : 0.7)
  }
  for (const c of CHAIRS) put(furn, c.x, c.z, 0.5, 0.5, 0.75)
  const rooms = Array.from({ length: Math.ceil(W * 4) * Math.ceil(D * 4) }, (_, n) => roomAt((n % (W * 4)) / 4 + 0.12, Math.floor(n / (W * 4)) / 4 + 0.12))
  for (const l of LAMPS) {
    const room = roomAt(l.x, l.z)
    for (let j = Math.max(0, Math.floor((l.z - 4) * PPM)); j < Math.min(h, (l.z + 4) * PPM); j++)
      for (let i = Math.max(0, Math.floor((l.x - 4.5) * PPM)); i < Math.min(w, (l.x + 4.5) * PPM); i++) {
        if (rooms[Math.floor((j / PPM) * 4) * W * 4 + Math.floor((i / PPM) * 4)] !== room) continue
        const dx = Math.max(0, Math.abs(i / PPM - l.x) - l.w / 2), dz = j / PPM - l.z
        lamp[j * w + i]! += Math.exp(-(dx * dx + dz * dz) / 2.6)
      }
  }
  blur(wall, w, h, 8)
  blur(furn, w, h, 3)
  blur(lamp, w, h, 4)
  const px = new Uint8Array(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    px[i * 4] = Math.min(255, wall[i]! * 255)
    px[i * 4 + 1] = Math.min(255, furn[i]! * 255)
    px[i * 4 + 2] = Math.min(255, lamp[i]! * 200)
    px[i * 4 + 3] = 255
  }
  baked = new THREE.DataTexture(px, w, h)
  baked.magFilter = baked.minFilter = THREE.LinearFilter
  baked.needsUpdate = true
  return baked
}

function withBake<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = (s) => {
    s.uniforms.bakeMap = { value: bake() }
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBP; varying vec3 vBN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 bp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          bp = instanceMatrix * bp;
        #endif
        vBP = (modelMatrix * bp).xyz;
        vBN = inverseTransformDirection(transformedNormal, viewMatrix);`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D bakeMap; varying vec3 vBP; varying vec3 vBN;')
      .replace('#include <opaque_fragment>', `{
        vec3 wn = normalize(vBN);
        vec3 b = texture2D(bakeMap, (vBP.xz + wn.xz * 0.24) / vec2(${W.toFixed(1)}, ${D.toFixed(1)})).rgb;
        float side = 1.0 - abs(wn.y), low = 1.0 - smoothstep(0.0, 0.7, vBP.y);
        float ao = 1.0 - 0.6 * b.r;
        ao *= 1.0 - b.g * low * mix(0.72, 0.4, side);
        ao *= 1.0 - side * (0.24 * exp(-vBP.y * 6.0) + 0.16 * exp(-(${H.toFixed(1)} - vBP.y) * 5.0));
        ao *= mix(0.62, 1.0, smoothstep(-1.0, -0.1, wn.y) + step(${(H - 0.1).toFixed(2)}, vBP.y));
        outgoingLight *= ao * mix(0.78, 1.18, b.b) * (1.0 + 0.32 * step(wn.y, -0.5) * step(${(H - 0.1).toFixed(2)}, vBP.y));
      }
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'bake'
  return m
}

export interface MatOpt { map?: THREE.Texture; rough?: number; metal?: number; vertex?: boolean; double?: boolean; color?: string; key: string }
const cache = new Map<string, THREE.Material>()
/** rich: fiziki material (Yüksək). Qalan rejimlərdə ucuz Lambert */
export function material(rich: boolean, o: MatOpt): THREE.Material {
  const k = `${o.key}|${rich}`
  let m = cache.get(k)
  if (!m) {
    const base = { map: o.map ?? null, vertexColors: !!o.vertex, side: o.double ? THREE.DoubleSide : THREE.FrontSide, color: o.color ?? '#ffffff' }
    m = withBake(rich ? new THREE.MeshStandardMaterial({ ...base, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0 }) : new THREE.MeshLambertMaterial(base))
    cache.set(k, m)
  }
  return m
}

/* ---- Kodla çəkilən teksturalar (rəngi vuran boz çalarlar) ---- */
let seed = 7
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
function tile(size: number, draw: (g: CanvasRenderingContext2D, n: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d')!, size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}
const grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`
function planks(g: CanvasRenderingContext2D, n: number, rows: number) {
  const h = n / rows
  for (let r = 0; r < rows; r++) {
    const off = rnd() * n
    for (const k of [0, 1]) {
      const v = 205 + rnd() * 45
      g.fillStyle = grey(v)
      const x = (off + (k * n) / 2) % n
      for (const o of [0, -n]) g.fillRect(x + o, r * h, n / 2, h)
      g.fillStyle = grey(110, 0.6)
      g.fillRect(x, r * h, 1.5, h)
    }
    for (let i = 0; i < 16; i++) { g.fillStyle = grey(120, 0.08 + rnd() * 0.12); g.fillRect(0, r * h + rnd() * h, n, 0.6 + rnd() * 1.6) }
    g.fillStyle = grey(90, 0.6)
    g.fillRect(0, r * h, n, 1.5)
  }
}
function grain(g: CanvasRenderingContext2D) {
  g.fillStyle = grey(240); g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 90; i++) {
    const y = rnd() * 256, a = 0.5 + rnd() * 1.8
    g.strokeStyle = grey(130, 0.06 + rnd() * 0.14); g.lineWidth = 0.6 + rnd() * 2.6
    g.beginPath(); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin((x / 256) * Math.PI * 2 + i) * a); g.stroke()
  }
}
const make = {
  carpet: () => tile(512, (g, n) => {
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { g.fillStyle = grey((a + b) % 2 ? 226 : 240); g.fillRect((a * n) / 2, (b * n) / 2, n / 2, n / 2) }
    for (let i = 0; i < 26000; i++) { g.fillStyle = grey(rnd() > 0.5 ? 255 : 150, 0.22); g.fillRect(rnd() * n, rnd() * n, 2, 2) }
    g.fillStyle = grey(130, 0.35)
    for (const p of [0, n / 2]) { g.fillRect(p, 0, 1.5, n); g.fillRect(0, p, n, 1.5) }
  }),
  stone: () => tile(512, (g, n) => {
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { g.fillStyle = grey(236 + rnd() * 16); g.fillRect((a * n) / 2, (b * n) / 2, n / 2, n / 2) }
    for (let i = 0; i < 1800; i++) { g.fillStyle = grey(rnd() > 0.4 ? 170 : 255, 0.25); g.beginPath(); g.arc(rnd() * n, rnd() * n, 0.6 + rnd() * 2.4, 0, 7); g.fill() }
    g.fillStyle = grey(150, 0.8)
    for (const p of [0, n / 2]) { g.fillRect(p, 0, 3, n); g.fillRect(0, p, n, 3) }
  }),
  parquet: () => tile(512, (g, n) => planks(g, n, 8)),
  wood: () => tile(256, (g) => grain(g)),
  woodUp: () => tile(256, (g, n) => { g.translate(n, 0); g.rotate(Math.PI / 2); grain(g) }),
  raised: () => tile(512, (g, n) => {
    g.fillStyle = grey(238); g.fillRect(0, 0, n, n)
    g.fillStyle = grey(120, 0.55)
    for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) { g.beginPath(); g.arc(n / 2 + 20 + i * 16, 20 + j * 16, 3.6, 0, 7); g.arc(20 + i * 16, n / 2 + 20 + j * 16, 3.6, 0, 7); g.fill() }
    g.fillStyle = grey(110, 0.9)
    for (const p of [0, n / 2]) { g.fillRect(p, 0, 4, n); g.fillRect(0, p, n, 4) }
  }),
  ceiling: () => tile(512, (g, n) => {
    g.fillStyle = grey(244); g.fillRect(0, 0, n, n)
    for (let i = 0; i < 2600; i++) { g.fillStyle = grey(180, 0.3); g.fillRect(rnd() * n, rnd() * n, 1.6, 1.6) }
    for (const p of [0, n / 2]) { g.fillStyle = grey(255); g.fillRect(p, 0, 8, n); g.fillRect(0, p, n, 8); g.fillStyle = grey(170, 0.8); g.fillRect(p + 8, 0, 2, n); g.fillRect(0, p + 8, n, 2) }
  }),
  unit: () => tile(256, (g, n) => { // server blokunun üzü
    g.fillStyle = grey(225); g.fillRect(0, 0, n, n)
    g.fillStyle = grey(70)
    for (let x = 118; x < 236; x += 9) for (let y = 40; y < 220; y += 34) g.fillRect(x, y, 6, 20)
    g.fillStyle = grey(255); g.fillRect(6, 30, 8, 196); g.fillRect(242, 30, 8, 196)
    g.fillStyle = grey(130); g.fillRect(0, 0, n, 10); g.fillRect(0, n - 10, n, 10)
  }),
}
const texCache = new Map<string, THREE.Texture>()
export function detail(kind: keyof typeof make, rx = 1, ry = 1): THREE.Texture {
  const k = `${kind}|${rx}|${ry}`
  let t = texCache.get(k)
  if (!t) {
    const src = texCache.get(`${kind}|1|1`) ?? make[kind]()
    texCache.set(`${kind}|1|1`, src)
    t = rx === 1 && ry === 1 ? src : src.clone()
    t.repeat.set(rx, ry)
    t.needsUpdate = true
    texCache.set(k, t)
  }
  return t
}
