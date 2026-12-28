import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import type { Sim } from '../sim/engine'
import { hashSeed } from '../sim/rng'
import { noteInput, useGame, useSim } from '../store/game'
import { play } from '../ui/audio'
import { aim, spots, tension, visibleState, type Spot, type Use } from './interact'
import { collide, CORR0, CORR1, D, DESKS, GLASS, H, PLANTS, RACKS, roomAt, ROOMS, SOC_DESK, STATIC_BOXES, W, type Box } from './layout'
import { player, stats } from './state'
import { drawWallMap, seaTexture, signTexture, statusTexture } from './textures'

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color()
interface Inst { p: [number, number, number]; s: [number, number, number]; c: string; r?: [number, number, number] }
function fill(m: THREE.InstancedMesh, list: Inst[]) {
  list.forEach((i, n) => {
    M.compose(P.set(...i.p), Q.setFromEuler(E.set(...(i.r ?? [0, 0, 0]))), S.set(...i.s))
    m.setMatrixAt(n, M)
    m.setColorAt(n, C.set(i.c))
  })
  m.count = list.length
  m.instanceMatrix.needsUpdate = true
  if (m.instanceColor) m.instanceColor.needsUpdate = true
  m.computeBoundingSphere()
}
function Instances({ list, max, geo, basic, shadow = true }: { list: Inst[]; max?: number; geo: THREE.BufferGeometry; basic?: boolean; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => fill(ref.current!, list), [list])
  return (
    <instancedMesh ref={ref} args={[geo, undefined, max ?? list.length]} castShadow={shadow && !basic} receiveShadow={!basic}>
      {basic ? <meshBasicMaterial toneMapped={false} /> : <meshLambertMaterial />}
    </instancedMesh>
  )
}
const box = new THREE.BoxGeometry(1, 1, 1)
const cyl = new THREE.CylinderGeometry(0.5, 0.42, 1, 10)
const torso = new THREE.CylinderGeometry(0.17, 0.21, 0.56, 9)
const ball = new THREE.SphereGeometry(0.5, 12, 9)
const cap = new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.56)
const leaf = new THREE.ConeGeometry(0.5, 1, 6)
const asInst = (b: Box): Inst => ({ p: [b.x, b.y, b.z], s: [b.w, b.h, b.d], c: b.c })

const DEPT_COLOR: Record<string, string> = { Mühasibatlıq: '#5c7f8c', Satış: '#a5674a', Marketinq: '#8a6d8f', İT: '#3f6f64', Kadrlar: '#b0894a', Logistika: '#4f6690', Satınalma: '#7d7f55' }
const SKIN = ['#e3b796', '#d6a581', '#c8926d', '#edc7a8']
const HAIR = ['#2c211c', '#4a3527', '#1d1b1c', '#6d4c33', '#8b8580']
interface Body { x: number; z: number; ry: number; seated: boolean; shirt: string; n: number }

function People({ sim, alarm }: { sim: Sim; alarm: number }) {
  const level = Math.floor(alarm * 6)
  const { torsos, heads, hair, limbs } = useMemo(() => {
    const bodies: Body[] = sim.staff.filter((p) => p.desk !== null).map((p) => {
      const d = DESKS[p.desk!]!
      const n = hashSeed(p.id)
      const f = d.ry === 0 ? 1 : -1
      const up = n % 6 < level
      return { x: d.x + (up ? 0.5 : 0), z: d.z + f * (up ? 1.25 : 0.72), ry: d.ry + (up ? 0.8 : 0), seated: !up, shirt: DEPT_COLOR[p.dept] ?? '#667', n }
    })
    bodies.push({ x: 8.15, z: 18.9, ry: -Math.PI / 2, seated: true, shirt: '#33505c', n: 4 })
    bodies.push({ x: 21.5, z: 19.15, ry: 0, seated: level < 3, shirt: '#7b3f4c', n: 12 })
    bodies.push({ x: 29, z: 18.3, ry: 0, seated: false, shirt: '#3c4a52', n: 19 })
    const torsos: Inst[] = [], heads: Inst[] = [], hair: Inst[] = [], limbs: Inst[] = []
    for (const b of bodies) {
      const y = b.seated ? 0.8 : 1.12
      const fx = -Math.sin(b.ry), fz = -Math.cos(b.ry), rx = Math.cos(b.ry), rz = -Math.sin(b.ry)
      const skin = SKIN[b.n % 4]!, hr = HAIR[(b.n >> 3) % 5]!
      const long = (b.n >> 6) % 2 === 0
      torsos.push({ p: [b.x, y, b.z], s: [1, 1, 0.75], c: b.shirt, r: [0, b.ry, 0] })
      heads.push({ p: [b.x + fx * 0.02, y + 0.43, b.z + fz * 0.02], s: [0.21, 0.26, 0.23], c: skin, r: [0, b.ry, 0] })
      hair.push({ p: [b.x - fx * 0.02, y + (long ? 0.44 : 0.46), b.z - fz * 0.02], s: [0.25, long ? 0.36 : 0.27, 0.26], c: hr, r: [-0.35, b.ry, 0] })
      for (const s of [-1, 1]) {
        limbs.push({ p: [b.x + rx * s * 0.22 + fx * (b.seated ? 0.12 : 0), y + (b.seated ? 0.05 : -0.04), b.z + rz * s * 0.22 + fz * (b.seated ? 0.12 : 0)], s: [0.085, b.seated ? 0.4 : 0.52, 0.09], c: b.shirt, r: [b.seated ? 0.75 : 0, b.ry, 0] })
        if (b.seated) limbs.push({ p: [b.x + rx * s * 0.1 + fx * 0.22, 0.55, b.z + rz * s * 0.1 + fz * 0.22], s: [0.13, 0.13, 0.46], c: '#35424a', r: [0, b.ry, 0] })
        limbs.push(b.seated
          ? { p: [b.x + rx * s * 0.1 + fx * 0.42, 0.26, b.z + rz * s * 0.1 + fz * 0.42], s: [0.11, 0.5, 0.12], c: '#35424a', r: [0, b.ry, 0] }
          : { p: [b.x + rx * s * 0.09, 0.43, b.z + rz * s * 0.09], s: [0.13, 0.86, 0.14], c: '#35424a', r: [0, b.ry, 0] })
      }
    }
    return { torsos, heads, hair, limbs }
  }, [sim, level])
  return (
    <>
      <Instances list={torsos} geo={torso} max={45} />
      <Instances list={heads} geo={ball} max={45} shadow={false} />
      <Instances list={hair} geo={cap} max={45} shadow={false} />
      <Instances list={limbs} geo={box} max={280} shadow={false} />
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
    l.push({ p: [9.07, 1.1, 18.9], s: [0.004, 0.36, 0.6], c: '#dfe9ea' }, { p: [21.9, 1.0, 18.12], s: [0.46, 0.28, 0.004], c: '#dfe9ea' })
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
  const units = useMemo(() => RACKS.flatMap((r) => Array.from({ length: 9 }, (_, i): Inst => ({ p: [r.x, 0.28 + i * 0.21, 17.695], s: [0.8, 0.17, 0.02], c: i % 2 ? '#434f55' : '#3a454a' }))), [])
  return (
    <>
      <Instances list={units} geo={box} shadow={false} />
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
  return <mesh position={[0.09, 1.7, SOC_DESK.z]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[3.6, 1.9]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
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

function Building({ shadows }: { shadows: boolean }) {
  const boxes = useMemo(() => STATIC_BOXES.map(asInst), [])
  const pots = useMemo(() => PLANTS.map(([x, z]): Inst => ({ p: [x, 0.22, z], s: [0.4, 0.44, 0.4], c: '#b9a58c' })), [])
  const leaves = useMemo(() => PLANTS.flatMap(([x, z], n) => [0, 1, 2, 3, 4].map((i): Inst => ({ p: [x + Math.cos(i * 1.26 + n) * 0.14, 0.86 + (i % 2) * 0.2, z + Math.sin(i * 1.26 + n) * 0.14], s: [0.24, 0.95, 0.24], c: i % 2 ? '#5b8262' : '#456e52', r: [Math.sin(i * 1.26 + n) * 0.35, 0, -Math.cos(i * 1.26 + n) * 0.35] }))), [])
  const lamps = useMemo(() => {
    const l: Inst[] = []
    for (const x of [3, 8.5, 14, 19.5, 25, 29.5]) for (const z of [2.2, 5.8, 9.6]) l.push({ p: [x, H - 0.01, z], s: [1.8, 0.02, 0.35], c: '#fff8e8' })
    for (const x of [4, 11, 18, 25]) l.push({ p: [x, H - 0.01, 13.2], s: [1.6, 0.02, 0.2], c: '#fff8e8' })
    for (const [x, z] of [[3, 17.5], [7.3, 17.5], [14, 16.2], [14, 19.6], [21.5, 17.5], [28.5, 16.2]] as const) l.push({ p: [x, H - 0.01, z], s: [1.4, 0.02, 0.35], c: '#fff8e8' })
    return l
  }, [])
  const sea = useMemo(seaTexture, [])
  return (
    <>
      {ROOMS.map((r) => (
        <mesh key={r.id} rotation={[-Math.PI / 2, 0, 0]} position={[(r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2]} receiveShadow={shadows}>
          <planeGeometry args={[r.x1 - r.x0, r.z1 - r.z0]} /><meshLambertMaterial color={r.floor} />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[W / 2, H, D / 2]}><planeGeometry args={[W, D]} /><meshLambertMaterial color="#f3f1ea" emissive="#8f8d86" /></mesh>
      <Instances list={boxes} geo={box} />
      <Instances list={pots} geo={cyl} />
      <Instances list={leaves} geo={leaf} />
      <Instances list={lamps} geo={box} basic />
      <mesh position={[W / 2, 1.7, -1.4]}><planeGeometry args={[W + 8, 4.6]} /><meshBasicMaterial map={sea} toneMapped={false} /></mesh>
      {GLASS.map((g, i) => <mesh key={i} position={[g.x, g.y, g.z]}><boxGeometry args={[g.w, g.h, g.d]} /><meshLambertMaterial color={g.c} transparent opacity={0.22} depthWrite={false} /></mesh>)}
      <Sign text="SOC otağı" pos={[8.3, 2.55, CORR1 - 0.08]} ry={Math.PI} />
      <Sign text="Server otağı" pos={[14, 2.55, CORR1 - 0.08]} ry={Math.PI} />
      <Sign text="Direktor" pos={[21.5, 2.55, CORR1 - 0.08]} ry={Math.PI} />
      <Sign text="Açıq ofis" pos={[10.8, 2.55, CORR0 + 0.08]} />
      <Sign text="Xəzər Loqistika" pos={[29, 2.2, D - 0.08]} ry={Math.PI} w={3.4} />
    </>
  )
}

function ServerDoor({ open }: { open: boolean }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => {
    const m = ref.current!
    m.position.x += ((open ? 15.45 : 14) - m.position.x) * Math.min(1, dt * 5)
  })
  return <mesh ref={ref} position={[14, 1.08, CORR1 + 0.09]}><boxGeometry args={[1.42, 2.16, 0.06]} /><meshLambertMaterial color="#5f7078" /></mesh>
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
  useLayoutEffect(() => {
    const l = light.current!
    l.target.position.set(W / 2, 0, D / 2)
    l.target.updateMatrixWorld()
    l.shadow.autoUpdate = false // ofis demək olar ki, tərpənmir: kölgə yalnız lazım olanda çəkilir
    l.shadow.needsUpdate = true
  }, [quality, sig])
  const shadows = quality !== 'low'
  return (
    <>
      <hemisphereLight args={['#ffffff', '#c2b8a8', 2.5]} />
      <directionalLight ref={light} position={[W / 2 - 7, 20, D / 2 - 9]} intensity={1.5} color="#fff3dd" castShadow={shadows}
        shadow-mapSize={quality === 'high' ? [2048, 2048] : [1024, 1024]} shadow-camera-left={-19} shadow-camera-right={19} shadow-camera-top={15} shadow-camera-bottom={-15} shadow-camera-far={45} shadow-normalBias={0.06} />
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
        gl={{ antialias: settings.quality !== 'low', powerPreference: 'high-performance' }}
        camera={{ fov: 68, near: 0.05, far: 60, position: [player.x, 1.62, player.z] }}
        className="office"
        aria-label="Ofis"
      >
        <color attach="background" args={['#cfdfe2']} />
        <PerformanceMonitor bounds={() => [45, 75]} onDecline={() => setScale((s) => Math.max(0.6, s - 0.1))} onIncline={() => setScale((s) => Math.min(1, s + 0.1))} flipflops={4}>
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
