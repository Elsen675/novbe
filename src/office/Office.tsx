import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Sim } from '../sim/engine'
import { hashSeed } from '../sim/rng'
import { noteInput, useGame, useSim } from '../store/game'
import { play } from '../ui/audio'
import { aim, spots, tension, visibleState, type Spot, type Use } from './interact'
import { CHAIRS, collide, CORR0, CORR1, D, DESKS, FLOOR_BOXES, GLASS, H, KEYBOARDS, LAMPS, MONITORS, MUGS, PHONES, PLANTS, RACKS, roomAt, ROOMS, SOC_CHAIR, SOC_DESK, STATIC_BOXES, W, type Box, type Put } from './layout'
import { detail, material, type MatOpt } from './materials'
import { armchairGeo, BODY, chairGeo, deskLampGeo, keyboardGeo, laptopGeo, monitorGeo, mugGeo, phoneGeo, plantGeo, sofaGeo } from './models'
import { player, shots, stats } from './state'
import { artTexture, boardTexture, drawWallMap, seaTexture, signTexture, statusTexture } from './textures'

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), C = new THREE.Color()
interface Inst { p: [number, number, number]; s: [number, number, number]; c: string; r?: [number, number, number]; q?: THREE.Quaternion }
function fill(m: THREE.InstancedMesh, list: Inst[]) {
  list.forEach((i, n) => {
    M.compose(P.set(...i.p), i.q ? Q.copy(i.q) : Q.setFromEuler(E.set(...(i.r ?? [0, 0, 0]), 'YXZ')), S.set(...i.s))
    m.setMatrixAt(n, M)
    m.setColorAt(n, C.set(i.c))
  })
  m.count = list.length
  m.instanceMatrix.needsUpdate = true
  if (m.instanceColor) m.instanceColor.needsUpdate = true
  m.computeBoundingSphere()
}
const useRich = () => useGame((s) => s.settings.quality === 'high')
const PLAIN: MatOpt = { key: 'plain', rough: 0.72 }
const PAINTED: MatOpt = { key: 'painted', rough: 0.62, vertex: true }
const LEAVES: MatOpt = { key: 'leaves', rough: 0.7, vertex: true, double: true }
const SKINNY: MatOpt = { key: 'skin', rough: 0.6 }
const wood = (up = false): MatOpt => ({ key: `wood${up}`, rough: 0.5, map: detail(up ? 'woodUp' : 'wood') })
function Instances({ list, max, geo, basic, shadow = true, mat = PLAIN }: { list: Inst[]; max?: number; geo: THREE.BufferGeometry; basic?: boolean; shadow?: boolean; mat?: MatOpt }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const rich = useRich()
  useLayoutEffect(() => fill(ref.current!, list), [list])
  return (
    <instancedMesh ref={ref} args={[geo, basic ? undefined : material(rich, mat), max ?? list.length]} castShadow={shadow && !basic} receiveShadow={!basic}>
      {basic && <meshBasicMaterial toneMapped={false} />}
    </instancedMesh>
  )
}
const box = new THREE.BoxGeometry(1, 1, 1)
const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 20)
const GEO = { chair: chairGeo('#4d6f7e'), soc: chairGeo('#2c4753', true), boss: chairGeo('#3a2a22', true), monitor: monitorGeo(), keyboard: keyboardGeo(), phone: phoneGeo(), mug: mugGeo(), plant: plantGeo(), sofa: sofaGeo(), armchair: armchairGeo(), laptop: laptopGeo(), lamp: deskLampGeo() }
const asPut = (p: Put): Inst => ({ p: [p.x, p.y, p.z], s: p.s ?? [1, 1, 1], c: p.c ?? '#ffffff', r: [0, p.ry, 0] })
const MODELS: { geo: THREE.BufferGeometry; list: Inst[]; mat?: MatOpt; shadow?: boolean }[] = [
  { geo: GEO.chair, list: CHAIRS.map(asPut) },
  { geo: GEO.soc, list: [asPut(SOC_CHAIR)] },
  { geo: GEO.boss, list: [asPut({ x: 21.5, y: 0, z: 19.2, ry: 0 })] },
  { geo: GEO.monitor, list: MONITORS.map(asPut) },
  { geo: GEO.keyboard, list: KEYBOARDS.map(asPut), shadow: false },
  { geo: GEO.phone, list: PHONES.map(asPut), shadow: false },
  { geo: GEO.mug, list: MUGS.map(asPut), shadow: false },
  { geo: GEO.sofa, list: [asPut({ x: 26.4, y: 0, z: 19.8, ry: 0 })] },
  { geo: GEO.armchair, list: [asPut({ x: 20.8, y: 0, z: 16.9, ry: Math.PI - 0.15 }), asPut({ x: 22.2, y: 0, z: 16.9, ry: Math.PI + 0.15 })] },
  { geo: GEO.laptop, list: [asPut({ x: 21.95, y: 0.78, z: 18.3, ry: 0.2 })] },
  { geo: GEO.lamp, list: [asPut({ x: 22.4, y: 0.78, z: 18.4, ry: 0 }), asPut({ x: 9.0, y: 0.768, z: 19.6, ry: 1.2 })] },
  { geo: GEO.plant, mat: LEAVES, list: PLANTS.map(([x, z], n) => ({ p: [x, 0, z], s: [1, 0.92 + (n % 3) * 0.12, 1], c: '#ffffff', r: [0, n * 1.7, 0] })) },
]
const asInst = (b: Box): Inst => ({ p: [b.x, b.y, b.z], s: [b.w, b.h, b.d], c: b.c })

const DEPT_COLOR: Record<string, string> = { Mühasibatlıq: '#5c7f8c', Satış: '#a5674a', Marketinq: '#8a6d8f', İT: '#3f6f64', Kadrlar: '#b0894a', Logistika: '#4f6690', Satınalma: '#7d7f55' }
const SKIN = ['#edc3a2', '#dda983', '#c98f6b', '#f2cfb2']
const HAIR = ['#2f2420', '#523a2a', '#211e20', '#7a5638', '#9a938c']
const TROUSERS = ['#37444d', '#4a4f57', '#2f3b4a', '#5b5348']
interface Body { x: number; z: number; ry: number; seated: boolean; shirt: string; n: number; long?: boolean }
const UP = new THREE.Vector3(0, 1, 0)

function People({ sim, alarm }: { sim: Sim; alarm: number }) {
  const level = Math.floor(alarm * 6)
  const { torsos, heads, hair, limbs, dots } = useMemo(() => {
    const bodies: Body[] = sim.staff.filter((p) => p.desk !== null).map((p) => {
      const d = DESKS[p.desk!]!
      const n = hashSeed(p.id)
      const f = d.ry === 0 ? 1 : -1
      const up = n % 6 < level
      return { x: d.x + (up ? 0.5 : 0), z: d.z + f * (up ? 1.25 : 0.74), ry: d.ry + (up ? 0.8 : 0), seated: !up, shirt: DEPT_COLOR[p.dept] ?? '#667788', n }
    })
    bodies.push({ x: 8.16, z: 18.9, ry: -Math.PI / 2, seated: true, shirt: '#3d6473', n: 4, long: false })
    bodies.push({ x: 21.5, z: 19.16, ry: 0, seated: level < 3, shirt: '#8a3f50', n: 12, long: true })
    bodies.push({ x: 29, z: 18.3, ry: 0, seated: false, shirt: '#45606c', n: 32, long: false })
    const torsos: Inst[] = [], heads: Inst[] = [], hair: Inst[] = [], limbs: Inst[] = [], dots: Inst[] = []
    for (const b of bodies) {
      const sin = Math.sin(b.ry), cos = Math.cos(b.ry)
      /** Yerli nöqtə: sağ, yuxarı, irəli */
      const at = (r: number, y: number, f: number): [number, number, number] => [b.x + cos * r - sin * f, y, b.z - sin * r - cos * f]
      const limb = (p: [number, number, number], q: [number, number, number], rad: number, c: string) => {
        const u = new THREE.Vector3(...at(...p)), v = new THREE.Vector3(...at(...q)), d = v.clone().sub(u), len = d.length()
        limbs.push({ p: u.add(v).multiplyScalar(0.5).toArray(), s: [rad * 2, (len + rad * 2) / 2, rad * 2], c, q: new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()) })
      }
      const skin = SKIN[b.n % 4]!, hr = HAIR[(b.n >>> 3) % 5]!, legs = TROUSERS[(b.n >>> 5) % 4]!
      const long = b.long ?? (b.n >>> 6) % 2 === 0
      const size = 0.96 + ((b.n >>> 7) % 5) * 0.02
      const hip = b.seated ? 0.53 : 0.88
      const lean = b.seated ? 0.07 : 0
      torsos.push({ p: at(0, hip, 0), s: [size, 1, 0.68], c: b.shirt, r: [-lean, b.ry, 0] })
      const sh = hip + 0.46
      limb([0, hip + 0.53, lean * 0.5], [0, hip + 0.62, lean * 0.6], 0.045, skin)
      const hy = hip + 0.72, hf = lean * 0.7 + 0.015
      const tilt = b.seated ? -0.1 - ((b.n >>> 4) % 3) * 0.05 : 0
      const head = (r: number, y: number, f: number) => at(r, hy + y + f * tilt * 0.9, hf + f)
      heads.push({ p: head(0, 0, 0), s: [0.19, 0.245, 0.212], c: skin, r: [tilt, b.ry, 0] })
      hair.push({ p: head(0, 0.012, -0.012), s: [0.212, 0.262, 0.236], c: hr, r: [0.42, b.ry, 0] })
      if (long) dots.push({ p: head(0, -0.075, -0.078), s: [0.196, 0.3, 0.1], c: hr, r: [0, b.ry, 0] })
      for (const s of [-1, 1]) {
        dots.push({ p: head(s * 0.038, 0.012, 0.094), s: [0.021, 0.026, 0.014], c: '#1f2426', r: [0, b.ry, 0] })
        dots.push({ p: head(s * 0.04, 0.043, 0.093), s: [0.042, 0.009, 0.014], c: hr, r: [0, b.ry, 0] })
        dots.push({ p: head(s * 0.095, 0, 0), s: [0.03, 0.055, 0.04], c: skin, r: [0, b.ry, 0] })
        if (b.seated) {
          limb([s * 0.185, sh, 0.03], [s * 0.235, 0.82, 0.08], 0.05, b.shirt)
          limb([s * 0.235, 0.82, 0.08], [s * 0.16, 0.815, 0.34], 0.041, b.shirt)
          limb([s * 0.155, 0.812, 0.37], [s * 0.13, 0.795, 0.47], 0.03, skin)
          limb([s * 0.09, hip + 0.06, 0.02], [s * 0.1, hip + 0.045, 0.4], 0.075, legs)
          limb([s * 0.1, hip + 0.02, 0.41], [s * 0.1, 0.12, 0.39], 0.056, legs)
          limb([s * 0.1, 0.05, 0.37], [s * 0.105, 0.045, 0.52], 0.045, '#23282b')
        } else {
          limb([s * 0.185, sh, 0], [s * 0.225, 1.1, -0.01], 0.05, b.shirt)
          limb([s * 0.225, 1.1, -0.01], [s * 0.215, 0.9, 0.06], 0.042, b.shirt)
          limb([s * 0.215, 0.86, 0.07], [s * 0.21, 0.79, 0.09], 0.031, skin)
          limb([s * 0.085, 0.88, 0], [s * 0.095, 0.48, 0.01], 0.076, legs)
          limb([s * 0.095, 0.48, 0.01], [s * 0.095, 0.12, 0], 0.057, legs)
          limb([s * 0.095, 0.05, -0.02], [s * 0.1, 0.045, 0.14], 0.045, '#23282b')
        }
      }
      dots.push({ p: head(0, -0.018, 0.106), s: [0.026, 0.042, 0.032], c: skin, r: [0, b.ry, 0] })
      dots.push({ p: head(0, -0.062, 0.093), s: [0.052, 0.01, 0.014], c: '#a65f55', r: [0, b.ry, 0] })
    }
    return { torsos, heads, hair, limbs, dots }
  }, [sim, level])
  return (
    <>
      <Instances list={torsos} geo={BODY.torso} max={45} />
      <Instances list={heads} geo={BODY.head} max={45} mat={SKINNY} />
      <Instances list={hair} geo={BODY.hair} max={45} />
      <Instances list={limbs} geo={BODY.limb} max={620} mat={SKINNY} />
      <Instances list={dots} geo={BODY.dot} max={420} shadow={false} mat={SKINNY} />
    </>
  )
}

/** Monitorlar: adi ekran bir InstancedMesh-dir; qeyri-adi vəziyyətin üstündə ikon və mətn lövhəsi var */
function Screens({ sim, sig }: { sim: Sim; sig: string }) {
  const normal = useMemo(() => {
    const l: Inst[] = []
    for (const p of sim.staff) {
      if (p.desk === null || visibleState(sim, p.host!)) continue
      const d = DESKS[p.desk]!, f = d.ry === 0 ? 1 : -1
      const z = d.z - f * 0.2
      l.push({ p: [d.x, 1.13, z], s: [0.58, 0.34, 0.004], c: '#dfe9ea' })
      l.push({ p: [d.x - 0.2 * f, 1.12, z + f * 0.003], s: [0.12, 0.28, 0.004], c: ['#7ea3ad', '#a9bfc2', '#c9a77b'][p.desk % 3]! })
      for (let i = 0; i < 4; i++) l.push({ p: [d.x + 0.08 * f, 1.23 - i * 0.06, z + f * 0.003], s: [0.32 - ((p.desk * 7 + i * 5) % 5) * 0.03, 0.022, 0.004], c: '#93a8ae' })
    }
    for (const s of [-0.4, 0.4]) {
      l.push({ p: [SOC_DESK.x - 0.175, 1.18, SOC_DESK.z + s], s: [0.004, 0.42, 0.72], c: '#eef2f2' })
      for (let i = 0; i < 7; i++) l.push({ p: [SOC_DESK.x - 0.172, 1.34 - i * 0.05, SOC_DESK.z + s], s: [0.004, 0.018, 0.6 - ((i * 3) % 4) * 0.07], c: i ? '#9db3b9' : '#0f5e73' })
    }
    l.push({ p: [9.075, 1.143, 18.9], s: [0.004, 0.34, 0.58], c: '#dfe9ea' }, { p: [29.7, 1.421, 17.513], s: [0.46, 0.25, 0.004], c: '#dfe9ea' })
    return l
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, sig])
  const odd = sim.staff.filter((p) => p.host && visibleState(sim, p.host)).slice(0, 36)
  return (
    <>
      <Instances list={normal} geo={box} max={260} basic />
      {odd.map((p) => {
        const d = DESKS[p.desk!]!, f = d.ry === 0 ? 1 : -1, st = visibleState(sim, p.host!)!
        return <Plate key={p.id} pos={[d.x, 1.13, d.z - f * 0.195]} ry={d.ry} size={[0.58, 0.34]} {...st} />
      })}
    </>
  )
}
function Plate({ pos, ry, size, icon, text, color }: { pos: [number, number, number]; ry: number; size: [number, number]; icon: string; text: string; color: string }) {
  const map = useMemo(() => statusTexture(icon, text, color), [icon, text, color])
  useEffect(() => () => map.dispose(), [map])
  return <mesh position={pos} rotation={[0, ry, 0]}><planeGeometry args={size} /><meshBasicMaterial map={map} toneMapped={false} /></mesh>
}
function Sign({ text, pos, ry = 0, w = 1.3, bg }: { text: string; pos: [number, number, number]; ry?: number; w?: number; bg?: string }) {
  const map = useMemo(() => signTexture(text, bg), [text, bg])
  return <mesh position={pos} rotation={[0, ry, 0]}><planeGeometry args={[w, w * 0.1875]} /><meshBasicMaterial map={map} /></mesh>
}

function Racks({ sim }: { sim: Sim }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const leds = useMemo(() => RACKS.flatMap((r) => r.ids.flatMap((id, i) => Array.from({ length: 12 }, (_, k) => ({ id, k, x: r.x - 0.32 + (k % 6) * 0.06, y: (r.ids.length === 1 ? 1.25 : i ? 0.7 : 1.5) - Math.floor(k / 6) * 0.08 })))), [])
  const next = useRef(0)
  useFrame(({ clock }) => {
    if (clock.elapsedTime < next.current) return
    next.current = clock.elapsedTime + 0.18
    const m = ref.current!
    const beat = Math.floor(clock.elapsedTime / 0.18)
    leds.forEach((l, n) => {
      M.compose(P.set(l.x, l.y, 17.685), Q.identity(), S.set(0.03, 0.03, 0.01))
      m.setMatrixAt(n, M)
      const d = sim.devices[l.id]!
      const on = (hashSeed(l.id, l.k, beat) & 3) > 0
      const cut = d.kind === 'server' && sim.cutSegs.has(d.seg)
      const c = d.off ? '#15191b' : d.encrypted ? (beat % 4 < 2 ? '#e0503a' : '#3a1712') : d.busyWith ? '#4a9bd1' : !sim.online(l.id) || cut ? '#d9a045' : l.id === 'WEB-01' && sim.web.served < 0.9 ? (beat % 2 ? '#e9a23b' : '#4a3511') : on ? '#69c79b' : '#1f3d33'
      m.setColorAt(n, C.set(c))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  const units = useMemo(() => RACKS.flatMap((r) => Array.from({ length: 9 }, (_, i): Inst => ({ p: [r.x, 0.28 + i * 0.21, 17.725], s: [0.8, 0.19, 0.03], c: i % 2 ? '#6a777d' : '#59666c' }))), [])
  return (
    <>
      <Instances list={units} geo={box} shadow={false} mat={{ key: 'unit', rough: 0.45, metal: 0.3, map: detail('unit') }} />
      <instancedMesh ref={ref} args={[box, undefined, leds.length]} frustumCulled={false}><meshBasicMaterial toneMapped={false} /></instancedMesh>
      {RACKS.flatMap((r) => r.ids.map((id, i) => {
        const y = r.ids.length === 1 ? 1.42 : i ? 0.87 : 1.67
        const st = visibleState(sim, id)
        return <group key={id}>
          <Sign text={id} pos={[r.x + 0.02, y, 17.68]} ry={Math.PI} w={0.62} bg="#e9ecea00" />
          {st && <Plate pos={[r.x + 0.24, y - 0.18, 17.67]} ry={Math.PI} size={[0.26, 0.16]} {...st} />}
        </group>
      }))}
    </>
  )
}

function WallMap({ sim, sig }: { sim: Sim; sig: string }) {
  const [cv, tex] = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1024; c.height = 540
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return [c, t] as const
  }, [])
  useEffect(() => { drawWallMap(cv, sim); tex.needsUpdate = true }, [sim, sig, cv, tex])
  return <mesh position={[0.112, 1.7, SOC_DESK.z]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[3.6, 1.9]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
}

function Phones({ sim }: { sim: Sim }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useFrame(({ clock }) => {
    const m = ref.current!
    const blink = Math.floor(clock.elapsedTime * 4) % 2 === 0
    const calls = sim.calls.some((c) => !c.read)
    const lvl = tension(sim)
    let n = 0
    const put = (x: number, y: number, z: number, on: boolean) => {
      M.compose(P.set(x, y, z), Q.identity(), S.set(0.05, 0.03, 0.05))
      m.setMatrixAt(n, M)
      m.setColorAt(n++, C.set(on && blink ? '#ffb454' : '#3c4a4f'))
    }
    put(SOC_DESK.x + 0.18, 0.875, SOC_DESK.z - 1.05, calls)
    DESKS.forEach((d, i) => put(d.x + 0.58, 0.835, d.z + (d.ry === 0 ? 0.05 : -0.05), i % 7 < lvl * 7 - 1))
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[box, undefined, 37]} frustumCulled={false}><meshBasicMaterial toneMapped={false} /></instancedMesh>
}

const FLOOR: Record<string, { kind: 'carpet' | 'stone' | 'parquet' | 'raised'; m: number; rough: number }> = {
  open: { kind: 'carpet', m: 2, rough: 0.95 }, soc: { kind: 'carpet', m: 2, rough: 0.95 }, corridor: { kind: 'stone', m: 1.6, rough: 0.35 },
  reception: { kind: 'stone', m: 1.6, rough: 0.35 }, server: { kind: 'raised', m: 1.2, rough: 0.4 }, ceo: { kind: 'parquet', m: 1.8, rough: 0.45 },
}
function Picture({ map, pos, ry, size, frame = '#3a474d' }: { map: THREE.Texture; pos: [number, number, number]; ry: number; size: [number, number]; frame?: string }) {
  const rich = useRich()
  return (
    <group position={pos} rotation={[0, ry, 0]}>
      <mesh material={material(rich, { key: `frame${frame}`, color: frame, rough: 0.5 })} geometry={box} scale={[size[0] + 0.07, size[1] + 0.07, 0.03]} />
      <mesh position={[0, 0, 0.017]} material={material(rich, { key: `pic${map.uuid}`, map, rough: 0.6 })}><planeGeometry args={size} /></mesh>
    </group>
  )
}
const tall = (b: Box) => b.h > b.w && b.h > b.d
function Building({ shadows }: { shadows: boolean }) {
  const rich = useRich()
  const s = useMemo(() => {
    const cylinders: Inst[] = [
      { p: [13.3, 1.2, 11.7], s: [0.27, 0.4, 0.27], c: '#a9d3e0' }, // su balonu
      { p: [7.3, 1.75, CORR1 + 0.11], s: [0.36, 0.05, 0.36], c: '#2b373c', r: [Math.PI / 2, 0, 0] }, { p: [7.3, 1.75, CORR1 + 0.125], s: [0.32, 0.05, 0.32], c: '#fbfaf5', r: [Math.PI / 2, 0, 0] },
      { p: [15.2, 0.9, 11.72], s: [0.16, 0.14, 0.16], c: '#c56b4a' }, { p: [15.55, 0.94, 11.74], s: [0.1, 0.22, 0.1], c: '#e4ddd0' },
    ]
    const glow: Inst[] = [
      ...LAMPS.map((l): Inst => ({ p: [l.x, H - 0.012, l.z], s: [l.w, 0.02, l.d], c: '#fffaf0' })),
      { p: [0.1, 0.66, SOC_DESK.z], s: [0.02, 0.025, 3.6], c: '#5fc3d6' }, { p: [29, 1.035, 17.08], s: [2.8, 0.02, 0.03], c: '#ffe2ae' },
      { p: [14, 2.41, 18.02], s: [6.6, 0.02, 0.02], c: '#6cc6e6' },
      { p: [7.3, 1.79, CORR1 + 0.153], s: [0.012, 0.09, 0.004], c: '#2b373c' }, { p: [7.33, 1.75, CORR1 + 0.153], s: [0.07, 0.01, 0.004], c: '#c0452f' },
    ]
    const frames: Inst[] = LAMPS.map((l) => ({ p: [l.x, H - 0.008, l.z], s: [l.w + 0.1, 0.018, l.d + 0.1], c: '#c9cfcf' }))
    return { plain: [...STATIC_BOXES, ...FLOOR_BOXES].filter((b) => !b.m).map(asInst).concat(frames), wooden: STATIC_BOXES.filter((b) => b.m && !tall(b)).map(asInst), woodenUp: STATIC_BOXES.filter((b) => b.m && tall(b)).map(asInst), cylinders, glow }
  }, [])
  const tex = useMemo(() => ({ sea: seaTexture(), board: boardTexture(), art: [0, 1, 2].map(artTexture) }), [])
  return (
    <>
      {ROOMS.map((r) => {
        const f = FLOOR[r.id]!, w = r.x1 - r.x0, d = r.z1 - r.z0
        return (
          <mesh key={r.id} rotation={[-Math.PI / 2, 0, 0]} position={[(r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2]} receiveShadow={shadows}
            material={material(rich, { key: `floor-${r.id}`, color: r.floor, rough: f.rough, map: detail(f.kind, w / f.m, d / f.m) })}>
            <planeGeometry args={[w, d]} />
          </mesh>
        )
      })}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[W / 2, H, D / 2]} material={material(rich, { key: 'ceiling', color: '#ffffff', rough: 1, map: detail('ceiling', W / 1.2, D / 1.2) })}><planeGeometry args={[W, D]} /></mesh>
      <Instances list={s.plain} geo={box} />
      <Instances list={s.wooden} geo={box} mat={wood()} />
      <Instances list={s.woodenUp} geo={box} mat={wood(true)} />
      <Instances list={s.cylinders} geo={cyl} />
      <Instances list={s.glow} geo={box} basic />
      {MODELS.map((m, i) => <Instances key={i} list={m.list} geo={m.geo} mat={m.mat ?? PAINTED} shadow={m.shadow ?? true} />)}
      <mesh position={[W / 2, 1.35, -5]}><planeGeometry args={[56, 10.5]} /><meshBasicMaterial map={tex.sea} toneMapped={false} /></mesh>
      {GLASS.map((g, i) => <mesh key={i} position={[g.x, g.y, g.z]}><boxGeometry args={[g.w, g.h, g.d]} /><meshLambertMaterial color={g.c} transparent opacity={0.16} depthWrite={false} /></mesh>)}
      <Picture map={tex.board} pos={[5.2, 1.6, D - 0.1]} ry={Math.PI} size={[2, 1]} frame="#c9d0d2" />
      <Picture map={tex.art[0]!} pos={[6.6, 1.65, CORR0 + 0.1]} ry={0} size={[1.2, 0.8]} />
      <Picture map={tex.art[1]!} pos={[15, 1.65, CORR0 + 0.1]} ry={0} size={[1.2, 0.8]} />
      <Picture map={tex.art[2]!} pos={[17.6, 1.65, CORR1 - 0.1]} ry={Math.PI} size={[1.2, 0.8]} />
      <Picture map={tex.art[2]!} pos={[0.1, 1.65, 5.8]} ry={Math.PI / 2} size={[1.8, 1.2]} />
      <Picture map={tex.art[0]!} pos={[W - 0.1, 1.65, 5.8]} ry={-Math.PI / 2} size={[1.8, 1.2]} />
      <Picture map={tex.art[1]!} pos={[24.9, 1.65, 17.8]} ry={-Math.PI / 2} size={[1.5, 1]} frame="#5c3f2a" />
      <Sign text="SOC otağı" pos={[8.3, 2.55, CORR1 - 0.08]} ry={Math.PI} />
      <Sign text="Server otağı" pos={[14, 2.55, CORR1 - 0.08]} ry={Math.PI} />
      <Sign text="Direktor" pos={[21.5, 2.55, CORR1 - 0.08]} ry={Math.PI} />
      <Sign text="Açıq ofis" pos={[10.8, 2.55, CORR0 + 0.08]} />
      <Sign text="Xəzər Loqistika" pos={[29, 2.2, D - 0.115]} ry={Math.PI} w={3.4} />
    </>
  )
}

function ServerDoor({ open }: { open: boolean }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => {
    const m = ref.current!
    m.position.x += ((open ? 15.45 : 14) - m.position.x) * Math.min(1, dt * 5)
  })
  return <mesh ref={ref} position={[14, 1.08, CORR1 + 0.09]}><boxGeometry args={[1.42, 2.16, 0.06]} /><meshStandardMaterial color="#6f838c" roughness={0.4} metalness={0.3} /></mesh>
}

const keys = new Set<string>()
let sitting: { t: number } | null = null

function Player({ sim, doorOpen, onUse }: { sim: Sim; doorOpen: boolean; onUse: (u: Use) => void }) {
  const { camera, gl } = useThree()
  const target = useRef<Spot | null>(null)
  const bob = useRef(0)
  const list = useMemo(() => spots(sim), [sim])
  const teleport = useGame((s) => s.teleport)
  const use = useRef(onUse)
  use.current = onUse

  useEffect(() => {
    if (!teleport) return
    const r = ROOMS.find((x) => x.id === teleport.room)
    if (r) [player.x, player.z, player.yaw] = r.spawn
    player.pitch = -0.05
  }, [teleport])

  useEffect(() => {
    const el = gl.domElement
    const free = () => useGame.getState().screen === 'office' && !useGame.getState().overlay && !sitting
    let drag: number | null = null
    const look = (dx: number, dy: number) => {
      const k = 0.0022 * useGame.getState().settings.sensitivity
      player.yaw -= dx * k
      player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - dy * k))
    }
    const move = (e: PointerEvent) => {
      if (!free()) return
      if (document.pointerLockElement === el) look(e.movementX, e.movementY)
      else if (drag === e.pointerId) look(e.movementX * 1.6, e.movementY * 1.6)
    }
    const down = (e: PointerEvent) => {
      if (!free()) return
      drag = e.pointerId
      if (document.pointerLockElement !== el && e.pointerType === 'mouse') {
        // Brauzer icazə verməsə, siçanı basılı saxlayıb çəkməklə baxmaq olur
        try { void Promise.resolve(el.requestPointerLock()).catch(() => undefined) } catch { /* çəkmə rejimi qalır */ }
      }
    }
    const up = () => { drag = null }
    const kd = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (!free()) return
      noteInput()
      if (e.code === 'KeyE' && !e.repeat && target.current) { keys.clear(); play('key'); use.current(target.current.use); return }
      if (e.code.startsWith('Arrow')) e.preventDefault()
      keys.add(e.code)
    }
    const ku = (e: KeyboardEvent) => keys.delete(e.code)
    const blur = () => keys.clear()
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    window.addEventListener('blur', blur)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('keydown', kd)
      window.removeEventListener('keyup', ku)
      window.removeEventListener('blur', blur)
    }
  }, [gl])

  const visitT = useRef(0)
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const g = useGame.getState()
    const free = g.screen === 'office' && !g.overlay && !sitting
    if (!free) keys.clear()
    if (sitting) {
      sitting.t = Math.min(1, sitting.t + dt * 2.4)
      const k = sitting.t * sitting.t * (3 - 2 * sitting.t)
      camera.position.set(player.x + (SOC_DESK.x + 0.55 - player.x) * k, 1.62 - 0.42 * k, player.z + (SOC_DESK.z - player.z) * k)
      let dy = Math.PI / 2 - player.yaw
      dy = Math.atan2(Math.sin(dy), Math.cos(dy))
      camera.rotation.set(player.pitch * (1 - k), player.yaw + dy * k, 0, 'YXZ')
      if (sitting.t >= 1) { sitting = null; player.x = 4.6; player.z = SOC_DESK.z; player.yaw = Math.PI / 2; player.pitch = -0.05; g.setScreen('tools') }
      return
    }
    const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
    const s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
    if (f || s) {
      const v = ((keys.has('ShiftLeft') ? 5.2 : 3.1) * dt) / Math.hypot(f, s)
      const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw)
      ;[player.x, player.z] = collide(player.x + (-sin * f + cos * s) * v, player.z + (-cos * f - sin * s) * v, doorOpen)
      bob.current += dt * 9
    }
    if (shots.cam) {
      const c = shots.cam
      ;[player.x, player.z, player.yaw, player.pitch] = [c.x, c.z, c.yaw, c.pitch]
      camera.position.set(c.x, c.y, c.z)
      camera.rotation.set(c.pitch, c.yaw, 0, 'YXZ')
      return
    }
    camera.position.set(player.x, 1.62 + (g.settings.bob && (f || s) ? Math.sin(bob.current) * 0.022 : 0), player.z)
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
    const cp = Math.cos(player.pitch)
    target.current = free ? aim(list, player.x, 1.62, player.z, -Math.sin(player.yaw) * cp, Math.sin(player.pitch), -Math.cos(player.yaw) * cp) : null
    g.setPrompt(target.current?.label ?? null)
    if ((visitT.current += dt) > 0.4) {
      visitT.current = 0
      const room = roomAt(player.x, player.z)
      if (!sim.visited.has(room)) g.act({ type: 'visit', room }, true)
    }
  })
  return null
}

function Stats() {
  const { gl } = useThree()
  const acc = useRef({ n: 0, t: 0 })
  useFrame((_, dt) => {
    stats.calls = gl.info.render.calls
    stats.triangles = gl.info.render.triangles
    shots.frames++
    const a = acc.current
    a.n++; a.t += dt
    if (a.t > 0.5) { stats.fps = Math.round(a.n / a.t); a.n = 0; a.t = 0 }
  })
  return null
}

function Scene({ onUse, doorOpen }: { onUse: (u: Use) => void; doorOpen: boolean }) {
  const sim = useSim()
  const quality = useGame((s) => s.settings.quality)
  const sig = Object.values(sim.devices).map((d) => visibleState(sim, d.id)?.text[0] ?? '-').join('') + [...sim.cutSegs].join()
  const light = useRef<THREE.DirectionalLight>(null)
  const { gl, scene } = useThree()
  const shadows = quality !== 'low', rich = quality === 'high'
  useLayoutEffect(() => {
    if (!rich) return
    const gen = new THREE.PMREMGenerator(gl)
    const env = gen.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = env.texture
    scene.environmentIntensity = 0.42
    return () => { scene.environment = null; env.dispose(); gen.dispose() }
  }, [gl, scene, rich])
  useLayoutEffect(() => {
    const l = light.current!
    l.target.position.set(W / 2, 0, D / 2)
    l.target.updateMatrixWorld()
    l.shadow.autoUpdate = false // ofis demək olar ki, tərpənmir: kölgə yalnız lazım olanda çəkilir
    l.shadow.needsUpdate = true
  }, [quality, sig])
  return (
    <>
      <hemisphereLight args={['#fffdf8', '#d6cbbb', rich ? 1.95 : 3.35]} />
      {/* yuxarıdan zəif doldurucu işıq: formaları ayırır, kölgə salmır */}
      <directionalLight position={[6, 14, 9]} intensity={0.55} color="#fff6e6" />
      {/* gün işığı: alçaqdan, pəncərələrdən */}
      {shadows ? <directionalLight ref={light} position={[W / 2 - 13, 15, D / 2 - 22]} intensity={3.1} color="#ffe3b5" castShadow
        shadow-mapSize={quality === 'high' ? [4096, 4096] : [2048, 2048]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={13} shadow-camera-bottom={-13} shadow-camera-near={5} shadow-camera-far={50} shadow-normalBias={0.03} shadow-bias={-0.0004} />
        : <directionalLight ref={light} intensity={0} />}
      <Building shadows={shadows} />
      <ServerDoor open={doorOpen} />
      <People sim={sim} alarm={tension(sim)} />
      <Screens sim={sim} sig={sig} />
      <Racks sim={sim} />
      <WallMap sim={sim} sig={sig} />
      <Phones sim={sim} />
      <Player sim={sim} doorOpen={doorOpen} onUse={onUse} />
      <Stats />
    </>
  )
}

class Guard extends Component<{ children: ReactNode; fallback: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? this.props.fallback : this.props.children }
}

export function Office() {
  const sim = useSim()
  const { screen, settings, open, goTool, say } = useGame()
  const [doorOpen, setDoor] = useState(false)
  const [webgl] = useState(() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')) } catch { return false } })
  const [scale, setScale] = useState(1)
  const onUse = (u: Use) => {
    switch (u.kind) {
      case 'sit': sitting = { t: 0 }; break
      case 'phone': goTool('phone'); break
      case 'map': goTool('map'); break
      case 'playbook': open({ kind: 'playbook' }); break
      case 'talk': open({ kind: 'talk', who: u.who, person: true }); break
      case 'desk': case 'server': open({ kind: 'device', device: u.device }); break
      case 'cards': goTool('siem', 'source=door'); break
      case 'door': play('beep'); setDoor(!doorOpen); say(doorOpen ? 'Qapı bağlandı.' : 'Kart qəbul olundu, qapı açıldı.'); break
    }
  }
  const list = <FlatOffice sim={sim} onUse={(u) => (u.kind === 'sit' ? useGame.getState().setScreen('tools') : onUse(u))} />
  if (!webgl) return list
  const base = { low: 0.7, medium: 1, high: Math.min(window.devicePixelRatio, 1.5) }[settings.quality]
  return (
    <Guard fallback={list}>
      <Canvas
        key={settings.quality}
        shadows={settings.quality !== 'low' ? 'percentage' : false}
        dpr={base * scale}
        frameloop={screen === 'office' ? 'always' : 'demand'}
        gl={{ antialias: settings.quality !== 'low', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1, powerPreference: 'high-performance' }}
        camera={{ fov: 68, near: 0.05, far: 60, position: [player.x, 1.62, player.z] }}
        className="office"
        aria-label="Ofis"
      >
        <color attach="background" args={['#cfdfe2']} />
        <PerformanceMonitor bounds={() => [45, 75]} onDecline={() => !shots.on && setScale((s) => Math.max(0.6, s - 0.1))} onIncline={() => setScale((s) => Math.min(1, s + 0.1))} flipflops={4}>
          <Scene onUse={onUse} doorOpen={doorOpen} />
        </PerformanceMonitor>
      </Canvas>
    </Guard>
  )
}

/** WebGL olmayan kompüter üçün ehtiyat görünüş */
function FlatOffice({ sim, onUse }: { sim: Sim; onUse: (u: Use) => void }) {
  return (
    <div className="flat-office">
      <h2>Ofis</h2>
      <p>Bu brauzerdə 3D görünüş açılmadı. Hər şeyi buradan da edə bilərsən.</p>
      <div className="flat-grid">
        {spots(sim).filter((s) => s.use.kind !== 'door').map((s) => {
          const st = s.use.kind === 'desk' || s.use.kind === 'server' ? visibleState(sim, s.use.device) : null
          return <button key={s.id} onClick={() => onUse(s.use)}>{s.label}{st && <b> {st.icon} {st.text}</b>}</button>
        })}
      </div>
    </div>
  )
}
