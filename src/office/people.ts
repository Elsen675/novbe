import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

/** Microsoft Rocketbox insanları (MIT) və hərəkətləri: tools/art/people.py hazırlayır */
export interface Clip { n: number; bones: { name: string; q: Int16Array; still: boolean }[]; pos: number[] }
export interface Avatar { root: THREE.Object3D; color: THREE.Texture; normal: THREE.Texture }
export interface Crowd { fps: number; clips: Record<string, Clip>; avatars: Map<string, Avatar> }

const url = (p: string) => `${import.meta.env.BASE_URL}people/${p}`
async function texture(file: string, scale: number, srgb: boolean): Promise<THREE.Texture> {
  const blob = await (await fetch(url(file))).blob()
  const opt: ImageBitmapOptions = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }
  let img = await createImageBitmap(blob, opt)
  if (scale < 1) { const s = await createImageBitmap(img, { ...opt, resizeWidth: img.width * scale, resizeHeight: img.height * scale, resizeQuality: 'high' }); img.close(); img = s }
  const t = new THREE.Texture(img)
  t.flipY = false
  t.anisotropy = 4
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}
export function loadCrowd(names: string[], scale: number, track: <T>(p: Promise<T>) => Promise<T>): Promise<Crowd> {
  const l = new GLTFLoader()
  l.setMeshoptDecoder(MeshoptDecoder)
  const anim = track((async () => {
    const [idx, bin] = await Promise.all([(await fetch(url('anim.json'))).json() as Promise<{ fps: number; clips: Record<string, { n: number; at: number; bones: [string, number][]; pos: number[] }> }>, (await fetch(url('anim.bin'))).arrayBuffer()])
    const clips: Record<string, Clip> = {}
    for (const [k, c] of Object.entries(idx.clips)) {
      let at = c.at
      clips[k] = { n: c.n, pos: c.pos, bones: c.bones.map(([name, n]) => { const q = new Int16Array(bin, at, n * 4); at += n * 8; return { name, q, still: n === 1 } }) }
    }
    return { fps: idx.fps, clips }
  })())
  const people = names.map((n) => track((async () => {
    const [g, color, normal] = await Promise.all([l.loadAsync(url(`${n}.glb`)), texture(`${n}_c.webp`, scale, true), texture(`${n}_n.webp`, scale, false)])
    return [n, { root: g.scene, color, normal } satisfies Avatar] as const
  })()))
  return Promise.all([anim, Promise.all(people)]).then(([a, p]) => ({ ...a, avatars: new Map(p) }))
}

const A = new THREE.Quaternion(), B = new THREE.Quaternion(), Y = new THREE.Quaternion(), PW = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3()
/** Bir insanın skeleti: istənilən anda hərəkətin istənilən kadrını qoyur */
export class Rig {
  root: THREE.Object3D
  body: THREE.SkinnedMesh
  lod: THREE.SkinnedMesh
  private bones = new Map<string, THREE.Object3D>()
  constructor(a: Avatar) {
    this.root = clone(a.root)
    const m: THREE.SkinnedMesh[] = []
    this.root.traverse((o) => { if (o instanceof THREE.SkinnedMesh) m.push(o); else this.bones.set(o.name, o) })
    this.body = m.find((x) => x.name === 'body')!
    this.lod = m.find((x) => x.name === 'lod')!
  }
  pose(c: Clip, frame: number) {
    const f = ((frame % c.n) + c.n) % c.n, i = Math.floor(f), j = (i + 1) % c.n, k = f - i
    for (const b of c.bones) {
      const o = this.bones.get(b.name)
      if (!o) continue
      if (b.still) { o.quaternion.fromArray(b.q).normalize(); continue }
      A.fromArray(b.q, i * 4); B.fromArray(b.q, j * 4)
      A.normalize(); B.normalize()
      o.quaternion.copy(A.slerp(B, k))
    }
    const p = this.bones.get('Bip01')!, x = (n: number) => c.pos[i * 3 + n]! * (1 - k) + c.pos[j * 3 + n]! * k
    p.position.set(x(0), x(1), x(2))
  }
  /** Başı və boynu dünya oxu ətrafında döndərir */
  turn(angle: number) {
    if (Math.abs(angle) < 0.004) return
    for (const [n, w] of [['Bip01_Spine2', 0.2], ['Bip01_Neck', 0.35], ['Bip01_Head', 0.45]] as const) {
      const o = this.bones.get(n)
      if (!o?.parent) continue
      o.parent.updateWorldMatrix(true, false)
      o.parent.getWorldQuaternion(PW)
      Y.setFromAxisAngle(UP, angle * w)
      o.quaternion.premultiply(PW).premultiply(Y).premultiply(PW.invert())
    }
  }
  /** Pozanı adi (skeletsiz) həndəsəyə çevirir: uzaqdakı insanlar ucuz başa gəlir */
  freeze(full = false): THREE.BufferGeometry {
    const m = full ? this.body : this.lod
    this.root.updateMatrixWorld(true)
    m.skeleton.update()
    const src = m.geometry, n = src.getAttribute('position').count
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), suv = src.getAttribute('uv')
    for (let i = 0; i < n; i++) {
      m.getVertexPosition(i, V)
      V.applyMatrix4(m.matrixWorld).toArray(pos, i * 3)
      uv[i * 2] = suv.getX(i); uv[i * 2 + 1] = suv.getY(i)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setIndex(src.index)
    smoothNormals(g)
    g.computeBoundingSphere()
    return g
  }
}
/** Tikişlərdə iz qalmasın: eyni yerdəki təpələrin normalı ortalanır */
function smoothNormals(g: THREE.BufferGeometry) {
  g.computeVertexNormals()
  const p = g.getAttribute('position'), n = g.getAttribute('normal') as THREE.BufferAttribute, at = new Map<string, number[]>()
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 5000)},${Math.round(p.getY(i) * 5000)},${Math.round(p.getZ(i) * 5000)}`; const l = at.get(k); if (l) l.push(i); else at.set(k, [i]) }
  for (const l of at.values()) {
    if (l.length < 2) continue
    let x = 0, y = 0, z = 0
    for (const i of l) { x += n.getX(i); y += n.getY(i); z += n.getZ(i) }
    const d = Math.hypot(x, y, z) || 1
    for (const i of l) n.setXYZ(i, x / d, y / d, z / d)
  }
}
