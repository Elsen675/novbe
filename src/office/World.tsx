import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useGame } from '../store/game'
import type { Assets, Part } from './assets'
import { screenAtlas, SCREENS } from './desktops'
import { CORR1, GLASS, roomAt, ROOMS, seen, W } from './layout'
import { KIND_ID, lit, roomMaterials } from './pbr'
import { PROPS, type Prop } from './props'
import { player, shots } from './state'
import { artTexture, boardTexture, labelTexture } from './textures'

/** Öz teksturası olan səthlər ayrıca çəkilir (ekran, lövhə, etiket) */
const OWN = new Set(['screen', 'board', 'label', 'art'])
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color()
export function propMatrix(p: Prop, m = M): THREE.Matrix4 {
  const s = p.s ?? 1
  return m.compose(new THREE.Vector3(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.ry ?? 0), new THREE.Vector3(s, s, s))
}
function kinded(part: Part): THREE.BufferGeometry {
  const g = part.geo.clone()
  g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(KIND_ID[part.kind] ?? 0), 1))
  return g
}
/** Otağın bütün əşyaları bir həndəsəyə birləşir: yüzlərlə əşya, bir çəkim */
function mergeProps(a: Assets, list: Prop[], lod: '' | '_lo' | '_xl' = ''): THREE.BufferGeometry | null {
  const parts: THREE.BufferGeometry[] = []
  for (const p of list) {
    for (const part of (lod && (a.props.get(p.m + lod) ?? a.props.get(`${p.m}_lo`))) || a.props.get(p.m) || []) {
      if (OWN.has(part.kind)) continue
      const g = kinded(part)
      if (p.c) {
        // Rəngi dəyişən zona modeldə ağdır
        C.set(p.c)
        const t = g.getAttribute('tint') as THREE.BufferAttribute
        for (let i = 0; i < t.count; i++) if (t.getX(i) > 0.98 && t.getY(i) > 0.98 && t.getZ(i) > 0.98) t.setXYZ(i, C.r, C.g, C.b)
      }
      parts.push(g.applyMatrix4(propMatrix(p)))
    }
  }
  const g = parts.length ? mergeGeometries(parts) : null
  g?.computeBoundingSphere()
  return g
}

/** Otaqların parlaqlığı fərqlidir; göz kimi, kamera da girdiyi otağa uyğunlaşır */
const EXPOSURE: Record<string, number> = { open: 1, corridor: 1.15, soc: 1.45, server: 1.5, ceo: 2, reception: 1.1 }
function Eye() {
  useFrame(({ gl }, dt) => {
    const to = EXPOSURE[roomAt(player.x, player.z)] ?? 1
    gl.toneMappingExposure = shots.cam ? to : gl.toneMappingExposure + (to - gl.toneMappingExposure) * Math.min(1, dt * 2.5)
  })
  return null
}
/** Monitorların adi iş ekranları: bir atlas, bir çəkim. SIEM yalnız SOC-dadır. */
function Desktops({ assets }: { assets: Assets }) {
  const geo = useMemo(() => {
    const list = PROPS.filter((p) => p.m === 'monitor' || p.m === 'laptop')
    return mergeGeometries(list.map((p, n) => {
      const g = assets.props.get(p.m)!.find((q) => q.kind === 'screen')!.geo.clone().applyMatrix4(propMatrix(p))
      const k = p.id === 'soc0' ? 0 : p.id === 'soc1' || p.id === 'rauf' ? 1 : 2 + (n % (SCREENS - 2)), uv = g.getAttribute('uv') as THREE.BufferAttribute
      for (let i = 0; i < uv.count; i++) uv.setXY(i, ((k % 3) + uv.getX(i)) / 3, 1 - (Math.floor(k / 3) + uv.getY(i)) / 2)
      return g
    }))
  }, [assets])
  return geo && <mesh geometry={geo}><meshBasicMaterial map={screenAtlas()} toneMapped={false} color="#e6eaea" /></mesh>
}

/** Aşağı rejimdə çəkilməyən xırda əşyalar */
const TINY = new Set(['pens', 'tray', 'notes', 'bottle', 'frame', 'bag', 'outlet', 'smoke', 'cablebox', 'papers', 'notebook'])
/** Açıq ofis masa qruplarına bölünür ki, yaxındakı ətraflı, uzaqdakı yüngül çəkilsin */
function chunkOf(p: Prop): string {
  if (p.room !== 'open' || p.y > 2 || p.z > 11) return 'rest'
  return `${p.x < 10.8 ? 0 : p.x < 21.3 ? 1 : 2}${p.z < 5.85 ? 0 : 1}`
}
export type RoomKit = ReturnType<typeof roomMaterials>
export function useRooms(assets: Assets): RoomKit {
  const { gl } = useThree()
  const quality = useGame((s) => s.settings.quality)
  const mats = useMemo(() => roomMaterials(gl, assets, quality === 'low'), [gl, assets, quality])
  useEffect(() => () => mats.dispose(), [mats])
  return mats
}
/** Günəş: divar və döşəməyə bişirilib, burada yalnız mebel və insanlar üçündür. Kölgə xəritəsi bir dəfə çəkilir. */
function Sun({ stamp }: { stamp: unknown }) {
  const ref = useRef<THREE.DirectionalLight>(null)
  const quality = useGame((s) => s.settings.quality)
  useEffect(() => {
    const l = ref.current
    if (!l) return
    l.target.position.set(W / 2, 0, 5)
    l.target.updateMatrixWorld()
    l.shadow.autoUpdate = false
    l.shadow.needsUpdate = true
  }, [stamp, quality])
  if (quality === 'low') return null
  const size = quality === 'high' ? 4096 : 2048
  return <directionalLight ref={ref} position={[W / 2 - 13, 15, 5 - 22]} color={[1, 0.83, 0.62]} intensity={9} castShadow shadow-mapSize={[size, size / 2]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-camera-near={4} shadow-camera-far={50} shadow-normalBias={0.02} shadow-bias={-0.0004} />
}
function ServerDoor({ assets, mats, open }: { assets: Assets; mats: RoomKit; open: boolean }) {
  const ref = useRef<THREE.Mesh>(null)
  const geo = useMemo(() => mergeProps(assets, [{ m: 'door_leaf', x: 0, y: 0, z: 0 }])!, [assets])
  useFrame((_, dt) => {
    const m = ref.current!
    m.position.x += ((open ? 15.45 : 14) - m.position.x) * Math.min(1, dt * 5)
  })
  return <mesh ref={ref} geometry={geo} material={mats.rooms.server!.props} position={[14, 1.08, CORR1 + 0.1]} />
}
function Glass({ env }: { env: THREE.Texture }) {
  return GLASS.map((g, i) => <mesh key={i} position={[g.x, g.y, g.z]} renderOrder={2}><boxGeometry args={[g.w, g.h, 0.012]} /><meshStandardMaterial color="#dfeeee" transparent opacity={0.07} roughness={0.04} metalness={0} envMap={env} envMapIntensity={0.35} depthWrite={false} /></mesh>)
}

export function World({ assets, mats, doorOpen }: { assets: Assets; mats: RoomKit; doorOpen: boolean }) {
  const quality = useGame((s) => s.settings.quality)
  const geo = useMemo(() => ROOMS.map((r) => {
    const chunks = new Map<string, Prop[]>()
    for (const p of PROPS) if (p.room === r.id && !(quality === 'low' && TINY.has(p.m))) { const k = chunkOf(p); chunks.set(k, [...(chunks.get(k) ?? []), p]) }
    return {
      id: r.id,
      shell: mergeGeometries((assets.shell.get(`shell_${r.id}`) ?? []).map(kinded)),
      chunks: [...chunks.values()].map((l) => {
        const lo = mergeProps(assets, l, quality === 'low' ? '_xl' : '_lo')
        return { lo, hi: quality === 'low' ? null : mergeProps(assets, l), at: lo?.boundingSphere?.center ?? new THREE.Vector3(), r: lo?.boundingSphere?.radius ?? 0 }
      }),
    }
  }), [assets, quality])
  const rooms = useRef<THREE.Group>(null)
  useFrame(({ camera }) => {
    // Görünməyən otaqlar söndürülür; masa qrupu uzaqdadırsa, yüngül nüsxəsi çəkilir
    const here = roomAt(camera.position.x, camera.position.z), near = quality === 'high' ? 3 : 1.2
    geo.forEach((g, i) => {
      const o = rooms.current!.children[i]!
      o.visible = seen(here, g.id, doorOpen)
      g.chunks.forEach((c, k) => {
        const hi = !!c.hi && Math.hypot(c.at.x - camera.position.x, c.at.z - camera.position.z) - c.r < near
        const [a, b] = [o.children[1 + k * 2]!, o.children[2 + k * 2]!]
        a.visible = hi; b.visible = !hi
      })
    })
  })
  const own = useMemo(() => {
    const tex: Record<string, THREE.Texture> = { board: boardTexture(), label: labelTexture(), art0: artTexture(0), art1: artTexture(1), art2: artTexture(2) }
    const of = (p: Prop, kind: string) => (kind === 'art' ? p.id! : kind)
    return PROPS.flatMap((p) => (assets.props.get(p.m) ?? []).filter((q) => of(p, q.kind) in tex).map((q) => {
      const map = tex[of(p, q.kind)]!
      map.flipY = false
      return { geo: q.geo.clone().applyMatrix4(propMatrix(p)), mat: lit(assets, p.room!, mats.env[p.room!]!, new THREE.MeshStandardMaterial({ map, roughness: q.kind === 'board' ? 0.22 : 0.8 })) }
    }))
  }, [assets, mats])
  useEffect(() => () => geo.forEach((g) => { g.shell.dispose(); g.chunks.forEach((c) => { c.hi?.dispose(); c.lo?.dispose() }) }), [geo])
  return (
    <>
      <group ref={rooms}>
        {geo.map((g) => (
          <group key={g.id}>
            <mesh geometry={g.shell} material={mats.rooms[g.id]!.shell} castShadow />
            {g.chunks.flatMap((c, i) => [
              <mesh key={`h${i}`} geometry={c.hi ?? c.lo ?? undefined} material={mats.rooms[g.id]!.props} castShadow receiveShadow />,
              <mesh key={`l${i}`} geometry={c.lo ?? undefined} material={mats.rooms[g.id]!.props} castShadow receiveShadow />,
            ])}
          </group>
        ))}
      </group>
      {own.map((o, i) => <mesh key={i} geometry={o.geo} material={o.mat} />)}
      <Desktops assets={assets} />
      <Glass env={mats.env.corridor!} />
      <ServerDoor assets={assets} mats={mats} open={doorOpen} />
      <Sun stamp={geo} />
      <Eye />
    </>
  )
}
