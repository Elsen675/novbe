import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import * as THREE from 'three'
import type { Sim } from '../sim/engine'
import { hashSeed } from '../sim/rng'
import { noteInput, useGame, useSim } from '../store/game'
import { play } from '../ui/audio'
import { aim, spots, tension, visibleState, type Spot, type Use } from './interact'
import { collide, CORR0, CORR1, D, RACKS, roomAt, ROOMS, SOC_DESK, W } from './layout'
import { PROPS } from './props'
import { loadAssets, loadProgress, type Assets } from './assets'
import { propMatrix, useRooms, World } from './World'
import { People } from './People'
import { Effects } from './Effects'
import { player, shots, stats } from './state'
import { drawWallMap, signTexture, statusTexture } from './textures'

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color()
const box = new THREE.BoxGeometry(1, 1, 1)
const INK = '#24292c'

/** Kompüter qeyri-adi vəziyyətdədirsə, monitorun üstündə ikon və mətn lövhəsi görünür */
function Screens({ sim }: { sim: Sim }) {
  const odd = sim.staff.filter((p) => p.host && visibleState(sim, p.host)).slice(0, 36)
  return (
    <>
      {odd.map((p) => {
        const m = PROPS.find((x) => x.id === `ws${p.desk}`)!
        P.set(0, 0.381, 0.007).applyMatrix4(propMatrix(m))
        return <Plate key={p.id} pos={P.toArray()} ry={m.ry ?? 0} size={[0.6, 0.342]} {...visibleState(sim, p.host!)!} />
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
  return <mesh position={pos} rotation={[0, ry, 0]}><planeGeometry args={[w, w * 0.1875]} /><meshBasicMaterial map={map} toneMapped={false} color="#d9dddd" /></mesh>
}

function Racks({ sim }: { sim: Sim }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const leds = useMemo(() => RACKS.flatMap((r) => r.ids.flatMap((id, i) => Array.from({ length: 12 }, (_, k) => ({ id, k, x: r.x - 0.32 + (k % 6) * 0.06, y: (r.ids.length === 1 ? 1.27 : i ? 0.72 : 1.52) - Math.floor(k / 6) * 0.06 })))), [])
  const next = useRef(0)
  useFrame(({ clock }) => {
    if (clock.elapsedTime < next.current) return
    next.current = clock.elapsedTime + 0.18
    const m = ref.current!
    const beat = Math.floor(clock.elapsedTime / 0.18)
    leds.forEach((l, n) => {
      M.compose(P.set(l.x, l.y, 17.706), Q.identity(), S.set(0.028, 0.014, 0.006))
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
  return (
    <>
      <instancedMesh ref={ref} args={[box, undefined, leds.length]} frustumCulled={false}><meshBasicMaterial toneMapped={false} /></instancedMesh>
      {RACKS.flatMap((r) => r.ids.map((id, i) => {
        const y = r.ids.length === 1 ? 1.42 : i ? 0.87 : 1.67
        const st = visibleState(sim, id)
        return <group key={id}>
          <Sign text={id} pos={[r.x + 0.02, y, 17.703]} ry={Math.PI} w={0.6} bg={INK} />
          {st && <Plate pos={[r.x + 0.24, y - 0.18, 17.695]} ry={Math.PI} size={[0.26, 0.16]} {...st} />}
        </group>
      }))}
    </>
  )
}

function WallMap({ sim, sig }: { sim: Sim; sig: string }) {
  const [cv, tex] = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 2048; c.height = 1080
    c.getContext('2d')!.scale(2, 2)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return [c, t] as const
  }, [])
  useEffect(() => { drawWallMap(cv, sim); tex.needsUpdate = true }, [sim, sig, cv, tex])
  return <mesh position={[0.1245, 1.7, SOC_DESK.z]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[3.6, 1.9]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
}

const PHONES = PROPS.filter((p) => p.m === 'phone' && (p.room === 'open' || p.room === 'soc'))
/** Zəng işığı: SOC telefonu növbədəki zəngi, qalanları ümumi gərginliyi göstərir */
function Phones({ sim }: { sim: Sim }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useFrame(({ clock }) => {
    const m = ref.current!
    const blink = Math.floor(clock.elapsedTime * 4) % 2 === 0
    const calls = sim.calls.some((c) => !c.read)
    const lvl = tension(sim)
    PHONES.forEach((p, n) => {
      const on = n === 0 ? calls : n % 7 < lvl * 7 - 1
      M.makeTranslation(0.04, 0.0665, -0.096).scale(S.set(0.09, 0.008, 0.012)).premultiply(propMatrix(p))
      m.setMatrixAt(n, M)
      m.setColorAt(n, C.set(on && blink ? '#ffb454' : '#3c4a4f'))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[box, undefined, PHONES.length]} frustumCulled={false}><meshBasicMaterial toneMapped={false} /></instancedMesh>
}

function Outside({ view }: { view: THREE.Texture }) {
  return (
    <>
      <mesh position={[W / 2, 1.35, -5]}><planeGeometry args={[56, 10.5]} /><meshBasicMaterial map={view} toneMapped={false} /></mesh>
      <Sign text="SOC otağı" pos={[8.3, 2.55, CORR1 - 0.08]} ry={Math.PI} />
      <Sign text="Server otağı" pos={[14, 2.55, CORR1 - 0.08]} ry={Math.PI} />
      <Sign text="Direktor" pos={[21.5, 2.55, CORR1 - 0.08]} ry={Math.PI} />
      <Sign text="Açıq ofis" pos={[10.8, 2.55, CORR0 + 0.08]} />
      <Sign text="Xəzər Loqistika" pos={[29, 2.2, D - 0.08]} ry={Math.PI} w={3.4} />
    </>
  )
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

function Scene({ onUse, doorOpen, assets }: { onUse: (u: Use) => void; doorOpen: boolean; assets: Assets }) {
  const sim = useSim()
  const mats = useRooms(assets)
  const sig = Object.values(sim.devices).map((d) => visibleState(sim, d.id)?.text[0] ?? '-').join('') + [...sim.cutSegs].join()
  return (
    <>
      <Outside view={assets.view} />
      <World assets={assets} mats={mats} doorOpen={doorOpen} />
      <People sim={sim} alarm={tension(sim)} assets={assets} env={mats.env} doorOpen={doorOpen} />
      <Screens sim={sim} />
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
  const [broken, setBroken] = useState(false)
  const [assets, setAssets] = useState<Assets | null>(null)
  const texture = settings.quality === 'high' ? 1024 : 512
  useEffect(() => {
    let live = true
    if (webgl) void loadAssets(texture).then((a) => live && setAssets(a), () => live && setBroken(true))
    return () => { live = false }
  }, [texture, webgl])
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
  if (!webgl || broken) return list
  const base = { low: 0.7, medium: 1, high: Math.min(window.devicePixelRatio, 1.5) }[settings.quality]
  return (
    <Guard fallback={list}>
      {!assets && <Loading />}
      <Canvas
        key={settings.quality}
        dpr={base * scale}
        frameloop={screen === 'office' ? 'always' : 'demand'}
        gl={{ antialias: settings.quality !== 'low', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1, powerPreference: 'high-performance' }}
        camera={{ fov: 68, near: 0.05, far: 60, position: [player.x, 1.62, player.z] }}
        shadows={settings.quality !== 'low' ? 'percentage' : false}
        className="office"
        aria-label="Ofis"
      >
        <color attach="background" args={['#cfdfe2']} />
        <PerformanceMonitor bounds={() => [45, 75]} onDecline={() => !shots.on && setScale((s) => Math.max(0.6, s - 0.1))} onIncline={() => setScale((s) => Math.min(1, s + 0.1))} flipflops={4}>
          {assets && <Scene onUse={onUse} doorOpen={doorOpen} assets={assets} />}
          {assets && settings.quality === 'high' && <Effects />}
        </PerformanceMonitor>
      </Canvas>
    </Guard>
  )
}

function Loading() {
  const pct = useSyncExternalStore(loadProgress.on, loadProgress.get)
  return (
    <div className="office-loading" role="status">
      <p>Ofis hazırlanır</p>
      <progress max={100} value={pct} aria-label="Yüklənmə" />
      <span>{pct} %</span>
    </div>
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
