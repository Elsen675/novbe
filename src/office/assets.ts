import * as THREE from 'three'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { AVATARS } from './cast'
import { ROOMS } from './layout'
import { loadCrowd, type Crowd } from './people'

/** Bütün fayllar oyunun öz qovluğundadır (public/): xarici sorğu yoxdur. */
const url = (p: string) => `${import.meta.env.BASE_URL}${p}`
export const LAYER_COUNT = 12
export interface RoomLight { map: THREE.Texture; env: THREE.Texture }
export interface Assets {
  color: THREE.DataArrayTexture; normal: THREE.DataArrayTexture; macro: THREE.Texture; ao: THREE.Texture; probe: THREE.Texture; view: THREE.Texture
  light: Record<string, RoomLight>
  props: Map<string, Part[]>; shell: Map<string, Part[]>; crowd: Crowd
}
/** Bir material zonası olan həndəsə hissəsi */
export interface Part { kind: string; geo: THREE.BufferGeometry }

const progress = { done: 0, all: 0 }
const listeners = new Set<() => void>()
export const loadProgress = { get: () => (progress.all ? Math.round((progress.done / progress.all) * 100) : 0), on: (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } } }
function track<T>(p: Promise<T>): Promise<T> {
  progress.all++
  return p.then((v) => { progress.done++; listeners.forEach((f) => f()); return v })
}

async function strip(file: string, size: number, srgb: boolean): Promise<THREE.DataArrayTexture> {
  const blob = await (await fetch(url(file))).blob()
  const img = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const c = document.createElement('canvas')
  c.width = size; c.height = size * LAYER_COUNT
  const g = c.getContext('2d', { willReadFrequently: true })!
  const n = img.width
  for (let i = 0; i < LAYER_COUNT; i++) g.drawImage(img, 0, i * n, n, n, 0, i * size, size, size)
  img.close()
  const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, size, size * LAYER_COUNT).data.buffer), size, size, LAYER_COUNT)
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}
async function image(file: string, repeat = false): Promise<THREE.Texture> {
  const t = await new THREE.TextureLoader().loadAsync(url(file))
  t.flipY = false
  t.anisotropy = 4
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
async function exr(file: string): Promise<THREE.DataTexture> {
  const t = await new EXRLoader().loadAsync(url(file))
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.generateMipmaps = false
  return t
}
async function glb(file: string): Promise<Map<string, Part[]>> {
  const l = new GLTFLoader()
  l.setMeshoptDecoder(MeshoptDecoder)
  const g = await l.loadAsync(url(file))
  g.scene.updateMatrixWorld(true)
  const out = new Map<string, Part[]>()
  for (const root of g.scene.children) {
    const parts: Part[] = []
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      parts.push({ kind: (o.material as THREE.Material).name, geo: plain(o.geometry as THREE.BufferGeometry, o.matrixWorld) })
    })
    out.set(root.name, parts)
  }
  return out
}
/** Sıxılmış atributları adi float-a açır (sonra otaq üzrə birləşdirilir) */
function plain(g: THREE.BufferGeometry, m: THREE.Matrix4): THREE.BufferGeometry {
  const o = new THREE.BufferGeometry()
  for (const [from, to, n] of [['position', 'position', 3], ['normal', 'normal', 3], ['uv', 'uv', 2], ['uv1', 'lm', 2], ['color', 'tint', 3]] as const) {
    const a = g.getAttribute(from)
    const out = new Float32Array(g.getAttribute('position').count * n)
    if (a) for (let i = 0; i < a.count; i++) { out[i * n] = a.getX(i); out[i * n + 1] = a.getY(i); if (n === 3) out[i * n + 2] = a.getZ(i) }
    else if (to === 'tint') out.fill(1)
    o.setAttribute(to, new THREE.BufferAttribute(out, n))
  }
  o.setIndex(g.index)
  o.applyMatrix4(m)
  return o
}

let pending: { size: number; p: Promise<Assets> } | null = null
/** size: material teksturasının ölçüsü (Yüksək 1024, qalanları 512) */
export function loadAssets(size: number): Promise<Assets> {
  if (pending?.size === size) return pending.p
  progress.done = progress.all = 0
  const p = (async (): Promise<Assets> => {
    const rooms = Promise.all(ROOMS.map(async (r) => [r.id, { map: await track(exr(`light/${r.id}.exr`)), env: await track(exr(`light/${r.id}_env.exr`)) }] as const))
    const [color, normal, macro, ao, probe, props, shell, light, crowd, view] = await Promise.all([
      track(strip('tex/surf_c.webp', size, true)), track(strip('tex/surf_n.webp', size, false)), track(image('tex/macro.webp', true)), track(image('tex/props_ao.webp')),
      track(exr('light/probe.exr')), track(glb('models/props.glb')), track(glb('models/shell.glb')), rooms, loadCrowd([...new Set(AVATARS)], size === 1024 ? 1 : 0.5, track), track(image('tex/view.webp')),
    ])
    view.colorSpace = THREE.SRGBColorSpace
    view.flipY = true
    return { view, color, normal, macro, ao, probe, props, shell, crowd, light: Object.fromEntries(light) }
  })()
  pending = { size, p }
  p.catch(() => { pending = null })
  return p
}
