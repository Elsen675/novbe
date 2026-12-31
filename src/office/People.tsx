import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Sim } from '../sim/engine'
import { hashSeed } from '../sim/rng'
import { useGame } from '../store/game'
import type { Assets } from './assets'
import { castAll, NPC_AVATAR } from './cast'
import { DESKS, roomAt, seen } from './layout'
import { Rig, type Clip } from './people'
import { lit } from './pbr'
import { player, shots } from './state'

interface Actor { id: string; avatar: string; room: string; x: number; z: number; ry: number; clip: string; phase: number }
const near = { low: 0, medium: 4, high: 6 } as const

/** level: 0–6, gərginlik. Qalxanların sayı onunla artır. */
function actors(sim: Sim, level: number): Actor[] {
  const cast = castAll(sim.staff.filter((p) => p.desk !== null)), out: Actor[] = []
  const sexOf = (a: string) => (a.includes('Female') ? 'f' : 'm')
  for (const p of sim.staff) {
    if (p.desk === null) continue
    const d = DESKS[p.desk]!, n = hashSeed(p.id), f = d.ry === 0 ? 1 : -1, avatar = cast.get(p.id)!
    const up = n % 6 < level
    const sit = ['type1', 'type2', 'relax', 'type1', 'look'][(n >>> 5) % 5]!
    out.push({ id: p.id, avatar, room: 'open', x: d.x + (up ? 0.62 : 0), z: d.z + f * (up ? 1.15 : 0.66), ry: d.ry + (up ? 0.6 : 0), clip: `${sexOf(avatar)}_${up ? (n % 2 ? 'nervous' : 'talk') : sit}`, phase: (n >>> 3) % 170 })
  }
  out.push({ id: 'rauf', avatar: NPC_AVATAR.rauf!, room: 'soc', x: 8.25, z: 18.9, ry: -Math.PI / 2, clip: 'm_type2', phase: 20 })
  out.push({ id: 'rehber', avatar: NPC_AVATAR.rehber!, room: 'ceo', x: 21.5, z: level < 3 ? 19.0 : 19.15, ry: 0, clip: level < 3 ? 'f_type1' : 'f_nervous', phase: 0 })
  out.push({ id: 'qebul', avatar: NPC_AVATAR.qebul!, room: 'reception', x: 29, z: 18.3, ry: 0, clip: 'm_stand', phase: 0 })
  return out
}

export function People({ sim, alarm, assets, env, doorOpen }: { sim: Sim; alarm: number; assets: Assets; env: Record<string, THREE.Texture>; doorOpen: boolean }) {
  const level = Math.floor(alarm * 6)
  const quality = useGame((s) => s.settings.quality)
  const list = useMemo(() => actors(sim, level), [sim, level])
  const { crowd } = assets
  const rigs = useRef(new Map<string, Rig>())
  const mats = useMemo(() => {
    const cache = new Map<string, THREE.MeshStandardMaterial>()
    return (a: string, room: string) => {
      const k = `${a}|${room}`
      let m = cache.get(k)
      if (!m) {
        const v = crowd.avatars.get(a)!
        m = lit(assets, room, env[room]!, new THREE.MeshStandardMaterial({ map: v.color, normalMap: v.normal, roughness: 1, metalness: 0, alphaTest: 0.45, side: THREE.DoubleSide }), true)
        cache.set(k, m)
      }
      return m
    }
  }, [assets, crowd, env])
  // Hər insanın donmuş pozası: skelet hesablanmır, bir adi çəkimdir
  const still = useMemo(() => {
    const tmp = new Map<string, Rig>()
    return list.map((a) => {
      let r = tmp.get(a.avatar)
      if (!r) tmp.set(a.avatar, (r = new Rig(crowd.avatars.get(a.avatar)!)))
      r.pose(crowd.clips[a.clip]!, a.phase)
      return r.freeze()
    })
  }, [list, crowd])
  useEffect(() => () => still.forEach((g) => g.dispose()), [still])
  const group = useRef<THREE.Group>(null)
  const turn = useRef(new Map<string, number>())
  const pick = useRef({ t: 0, ids: new Set<string>() })
  useEffect(() => { const g = group.current!, r = rigs.current; return () => { r.forEach((x) => g.remove(x.root)); r.clear() } }, [crowd, mats])
  useFrame(({ clock }, dt) => {
    const max = near[quality], o = useGame.getState().overlay, who = o?.kind === 'talk' ? o.who : null
    const pk = pick.current
    if ((pk.t -= dt) <= 0 || shots.cam) {
      pk.t = 0.25
      const sorted = max ? list.map((a) => ({ a, d: Math.hypot(a.x - player.x, a.z - player.z) - (pk.ids.has(a.id) ? 0.5 : 0) })).filter((v) => v.d < 9).sort((p, q) => p.d - q.d).slice(0, max) : []
      pk.ids = new Set(sorted.map((v) => v.a.id))
    }
    list.forEach((a, i) => {
      const on = pk.ids.has(a.id), mesh = group.current!.children[i] as THREE.Mesh
      mesh.visible = !on && seen(roomAt(player.x, player.z), a.room, doorOpen)
      let r = rigs.current.get(a.id)
      if (!on) { if (r) r.root.visible = false; return }
      if (!r) {
        r = new Rig(crowd.avatars.get(a.avatar)!)
        r.lod.visible = false
        r.body.material = mats(a.avatar, a.room)
        r.body.frustumCulled = false
        r.body.receiveShadow = true
        rigs.current.set(a.id, r)
        group.current!.add(r.root)
      }
      r.root.visible = true
      r.root.position.set(a.x, 0, a.z)
      r.root.rotation.y = a.ry + Math.PI
      const clip: Clip = crowd.clips[a.clip]!
      r.pose(clip, a.phase + (shots.cam ? 0 : clock.elapsedTime * crowd.fps))
      let want = 0
      if (who === a.id) {
        want = Math.atan2(player.x - a.x, player.z - a.z) - (a.ry + Math.PI)
        want = Math.max(-1.35, Math.min(1.35, Math.atan2(Math.sin(want), Math.cos(want))))
      }
      const now = turn.current.get(a.id) ?? 0, next = now + (want - now) * Math.min(1, dt * 4)
      turn.current.set(a.id, next)
      r.turn(next)
    })
  })
  return (
    <group ref={group}>
      {list.map((a, i) => <mesh key={a.id} geometry={still[i]} position={[a.x, 0, a.z]} rotation={[0, a.ry + Math.PI, 0]} material={mats(a.avatar, a.room)} receiveShadow castShadow />)}
    </group>
  )
}
