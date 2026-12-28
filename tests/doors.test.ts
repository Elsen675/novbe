import { describe, expect, it } from 'vitest'
import { scenarioById } from '../src/scenarios'
import { check } from '../src/sim/conditions'
import { Sim } from '../src/sim/engine'
import type { Carry } from '../src/sim/instantiate'
import { findEvidence } from '../src/sim/query'
import type { Person } from '../src/sim/staff'
import { GOOD, until } from './players'

const CAMP = 77
const play = (id: string, seed: number, f: (s: Sim, r: (k: string) => string, p: (k: string) => Person) => void, carry: Carry = {}) => {
  const s = new Sim(scenarioById(id)!, { seed, campaignSeed: CAMP, carry })
  const val = (k: string) => { const v = s.inst.cast[k]!; return typeof v === 'string' ? v : v.id }
  f(s, val, (k) => s.inst.cast[k] as Person)
  s.handover()
  return s
}
/** Hadisə 6: hər girişlə qazanmaq, uduzmaq və hesabatdakı bağ */
function h6With(carry: Carry, door: string, text: string, user?: string) {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const s = play('h6', seed, GOOD.h6!, carry)
    expect(s.inst.cast.door).toBe(door)
    if (user) expect((s.inst.cast.eu as Person).id).toBe(user)
    const o = s.outcome()
    expect(o.win, `seed ${seed}: ${JSON.stringify(o.goals.filter((g) => !g.ok))}`).toBe(true)
    expect(s.spec.report.story.filter((x) => !x.when || check(s, x.when)).some((x) => x.text.includes(text))).toBe(true)
    for (const e of s.spec.evidence) if (!e.when || check(s, e.when)) expect(findEvidence(s, e.ev).length, `${door} ${e.ev}`).toBeGreaterThan(0)
    expect(play('h6', seed, () => undefined, carry).outcome().win).toBe(false)
  }
}

describe('bölmə 8: hadisələrin bağlanması', () => {
  it('H1: sessiya açıq qalıbsa', () => {
    const s = play('h1', 3, (x, r) => { until(x, 12); x.act({ type: 'retract', mail: 'phish' }); x.act({ type: 'resetPw', user: r('victim') }) })
    expect(s.outcome().win).toBe(true)
    const c = s.outcome().carry
    expect(c.door_session?.user).toBe((s.inst.cast.victim as Person).id)
    h6With(c, 'door_session', '12 gün əvvəl', c.door_session!.user)
  })
  it('H2: MFA tələb olunmayıbsa', () => {
    const s = play('h2', 3, (x, r) => { until(x, 12); x.act({ type: 'resetPw', user: r('victim') }); x.act({ type: 'killSessions', user: r('victim') }) })
    expect(s.outcome().win).toBe(true)
    const c = s.outcome().carry
    h6With(c, 'door_account', '9 gün əvvəl', c.door_account!.user)
  })
  it('H3: ikinci cihaz qaçırılıbsa', () => {
    const s = play('h3', 3, (x, _r, p) => { until(x, 15); x.act({ type: 'isolate', device: p('victim').host! }) })
    expect(s.outcome().win).toBe(true)
    const c = s.outcome().carry
    expect(c.door_device?.device).toBe((s.inst.cast.second as Person).host)
    h6With(c, 'door_device', '7 gün əvvəl', c.door_device!.user)
  })
  it('H4: səssiz giriş qaçırılıbsa', () => {
    const s = play('h4', 3, (x) => { until(x, 10); x.act({ type: 'rateLimit', on: true }); x.act({ type: 'talk', who: 'rehber', node: 'scrub', person: true }); x.act({ type: 'scrub', on: true }) })
    expect(s.outcome().win).toBe(true)
    h6With(s.outcome().carry, 'door_web', '4 gün əvvəl')
  })
  it('hamısı bağlıdırsa, təchizatçı hesabı və daha çox vaxt', () => {
    h6With({}, 'vendor', 'kənar təchizatçının')
    const enc = (c: Carry) => { const s = new Sim(scenarioById('h6')!, { seed: 2, campaignSeed: CAMP, carry: c }); while (!s.over && !s.happened.has('enc_file')) s.tick(); return s.t }
    expect(enc({}) - enc({ door_web: { day: 11 } })).toBeGreaterThanOrEqual(19 * 60)
  })
})

describe('Hadisə 6 tələləri', () => {
  const start = (s: Sim) => { until(s, 8); s.act({ type: 'cutSeg', seg: 'backup' }) }
  it('giriş bağlanmadan bərpa: yenidən şifrələnir', () => {
    const s = play('h6', 4, (x) => { start(x); x.act({ type: 'restore', backup: 'FILE-B' }) }, { door_web: { day: 11 } })
    expect(s.happened.has('reencrypt')).toBe(true)
  })
  it('bərpa etməyənə "bərpa pozulmayıb" yazılmır', () => {
    const goal = (s: Sim) => s.outcome().goals.find((g) => g.id === 'clean')!
    expect(goal(play('h6', 4, () => undefined)).skipped).toBe(true)
    const s = play('h6', 4, (x) => { start(x); x.act({ type: 'restore', backup: 'FILE-B' }) }, { door_web: { day: 11 } })
    expect(goal(s).skipped).toBeFalsy()
    expect(goal(s).ok).toBe(false)
  })
  it('ən son nüsxə yoluxmuşdur', () => {
    const t = play('h6', 4, (x) => {
      start(x)
      for (const u of ['adm.server', 'webadmin']) { x.act({ type: 'lock', user: u }) }
      x.act({ type: 'restore', backup: 'FILE-A' })
    }, { door_web: { day: 11 } })
    expect(t.happened.has('reencrypt')).toBe(true)
  })
  it('nüsxə qurğusu ayrılıbsa silinmir, ayrılmayıbsa silinir', () => {
    for (const a of [{ type: 'cutSeg', seg: 'backup' }, { type: 'cable', device: 'BKP-01' }] as const) {
      const s = play('h6', 4, (x) => { until(x, 8); x.act(a) }, { door_web: { day: 11 } })
      expect(s.backups.every((b) => !b.wiped)).toBe(true)
    }
    expect(play('h6', 4, () => undefined, { door_web: { day: 11 } }).backups.every((b) => b.wiped)).toBe(true)
  })
})
