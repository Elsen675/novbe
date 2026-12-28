import { describe, expect, it } from 'vitest'
import { GLOSSARY, TERM } from '../src/content/glossary'
import { PLAYBOOKS } from '../src/content/playbooks'
import { SCENARIOS } from '../src/scenarios'
import { check, condNames, PREDICATES } from '../src/sim/conditions'
import { Sim } from '../src/sim/engine'
import { findEvidence, searchLogs } from '../src/sim/query'
import { zScenario, type Cond } from '../src/sim/schema'
import type { Person } from '../src/sim/staff'
import { blockEverything, GOOD } from './players'

const SEEDS = Array.from({ length: 50 }, (_, i) => i * 7919 + 1)
const make = (sc: (typeof SCENARIOS)[number], seed: number) => new Sim(sc, { seed, campaignSeed: seed + 3 })
const val = (s: Sim) => (k: string) => { const v = s.inst.cast[k]!; return typeof v === 'string' ? v : v.id }
const per = (s: Sim) => (k: string) => s.inst.cast[k] as Person
const GOOD_IP = /^(10\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)/

describe.each(SCENARIOS.map((s) => [s.id, s] as const))('ssenari %s', (id, sc) => {
  const spec = zScenario.parse(sc)

  it('sxem və şərtlər düzgündür', () => {
    const conds: Cond[] = []
    JSON.stringify(spec, (k, v) => { if (['when', 'until', 'done', 'foothold', 'skipIf'].includes(k) && v) conds.push(v as Cond); return v as unknown })
    for (const c of conds) for (const n of condNames(c)) expect(PREDICATES, n).toHaveProperty(n)
    const ids = new Set([...spec.events.map((e) => e.id), ...spec.reputation.map((r) => r.ev), ...spec.dialogs.flatMap((d) => d.nodes.map((n) => n.ev)), ...spec.looks.map((l) => l.ev)])
    for (const e of spec.evidence) expect(ids.has(e.ev), e.ev).toBe(true)
    for (const c of conds) for (const s of JSON.stringify(c).matchAll(/(?:happened|pinned):([\w]+)/g)) expect(ids.has(s[1]!) || s[1] === 'reencrypt', s[1]).toBe(true)
  })

  it('50 seed: lazımlı bütün dəlillər alətlərdə tapılır', () => {
    for (const seed of SEEDS) {
      const s = make(sc, seed)
      while (!s.over) s.tick()
      for (const e of s.spec.evidence) if (e.key && (!e.when || check(s, e.when))) expect(findEvidence(s, e.ev).length, `${id} seed=${seed} ${e.ev}`).toBeGreaterThan(0)
    }
  })

  it('bütün IP və domenlər icazəli diapazondadır', () => {
    for (const seed of SEEDS.slice(0, 15)) {
      const s = make(sc, seed)
      while (!s.over) s.tick()
      const all = JSON.stringify([s.spec, s.logs, s.mails, s.nets, s.sessions])
      for (const m of all.matchAll(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g)) expect(m[0]).toMatch(GOOD_IP)
      for (const d of [...s.logs.map((l) => l.domain), ...s.mails.map((m) => m.from.split('@')[1]), ...s.mails.map((m) => m.replyTo.split('@')[1]), ...[...all.matchAll(/https?:\/\/([^/?"\\ ]+)/g)].map((m) => m[1])])
        if (d) expect(d).toMatch(/\.example$/)
    }
  })

  it('SIEM, hesab idarəetməsi və şəbəkə eyni hadisəni eyni göstərir', () => {
    for (const seed of SEEDS.slice(0, 15)) {
      const s = make(sc, seed)
      while (!s.over) s.tick()
      for (const x of s.sessions) {
        const l = s.logs.filter((r) => r.event === 'login_success' && r.t === x.start && r.user === x.user && r.ip === x.ip)
        expect(l.length, `${x.id}`).toBeGreaterThan(0)
      }
      for (const n of s.nets) expect(s.logs.some((r) => r.t === n.t && r.host === n.device)).toBe(true)
      for (const p of s.procs) if (p.start > -7000 && p.ev) expect(s.logs.some((r) => r.t === p.start && r.host === p.device && r.event === 'process_start')).toBe(true)
    }
  })

  it('kömək 3 pilləlidir və əsas dialoqlar işləyir', () => {
    const s = make(sc, 5)
    s.advance(600)
    if (!sc.hints.length) return
    for (let i = 0; i < 3; i++) expect(s.act({ type: 'hint' }).ok).toBe(true)
    expect(new Set(s.hints.map((h) => h.text)).size).toBe(3)
  })

  if (spec.tutorial) return

  it('yaxşı oyunçu qalib gəlir', () => {
    for (const seed of SEEDS) {
      const s = make(sc, seed)
      GOOD[id]!(s, val(s), per(s))
      s.handover()
      const o = s.outcome()
      expect(o.goals.filter((g) => !g.ok && !g.skipped).map((g) => g.id), `seed=${seed}`).toEqual([])
      expect(o.win, `seed=${seed} ${o.loseText}`).toBe(true)
      expect(o.carry).toEqual({})
    }
  })
  it('heç nə etməyən uduzur', () => {
    for (const seed of SEEDS) { const s = make(sc, seed); s.handover(); expect(s.outcome().win, `seed=${seed}`).toBe(false) }
  })
  it('hər şeyi bloklayan uduzur', () => {
    for (const seed of SEEDS) { const s = make(sc, seed); blockEverything(s); s.handover(); expect(s.outcome().win, `seed=${seed}`).toBe(false) }
  })
  it('siqnalların təxminən yarısı və ya çoxu zərərsizdir', () => {
    const t = spec.events.filter((e) => e.type === 'ticket')
    expect(t.filter((e) => !e.real).length * 2).toBeGreaterThanOrEqual(t.length - 1)
  })
})

describe('məzmun', () => {
  it('təlimatda ssenarinin konkret cavabı yoxdur', () => {
    const text = JSON.stringify(PLAYBOOKS).toLowerCase()
    expect(text).not.toMatch(/\.example|\d+\.\d+\.\d+\.\d+/)
    for (const sc of SCENARIOS) for (const seed of SEEDS) {
      const s = make(sc, seed)
      for (const v of Object.values(s.inst.cast)) {
        const list = typeof v === 'string' ? (v.includes('.') || v.length > 9 ? [v] : []) : [v.name, v.id, v.email, v.host ?? v.id]
        for (const x of list) expect(text.includes(x.toLowerCase()), x).toBe(false)
      }
    }
  })
  it('lüğət keçidləri mövcuddur', () => {
    const all = JSON.stringify({ PLAYBOOKS, GLOSSARY, SCENARIOS })
    for (const m of all.matchAll(/\[\[([\w]+)[|\]]/g)) expect(TERM, m[1]).toHaveProperty(m[1]!)
  })
  it('lüğət izahı izahsız termin işlətmir', () => {
    const bad: string[] = []
    for (const t of GLOSSARY) for (const o of GLOSSARY) {
      if (o.id === t.id || o.az.length < 4 || t.az.includes(o.az)) continue
      const bare = t.text.replace(/\[\[[^\]]+\]\]/g, '')
      if (new RegExp(`(^|[\\s"(])${o.az}([\\s.,:")]|$)`, 'i').test(bare)) bad.push(`${t.id} → ${o.id}`)
    }
    expect(bad).toEqual([])
  })
  it('Hazırlıq tapşırıqları sona qədər keçilir', () => {
    const s = make(SCENARIOS[0]!, 11)
    const x = per(s)('x')
    s.act({ type: 'visit', room: 'open' }); s.act({ type: 'visit', room: 'server' })
    const l = searchLogs(s, 'user=svc.scan event=login_failed')[0]!
    expect(l.ip).toBe(x.ip)
    s.act({ type: 'pin', kind: 'log', key: String(l.id), t: l.t, text: 'l', ev: l.ev })
    s.act({ type: 'pin', kind: 'device', key: x.host!, t: 0, text: 'd' })
    s.act({ type: 'talk', who: x.id, node: 'scan', person: false })
    s.act({ type: 'closeTicket', ticket: 'T-101', verdict: 'false', pins: [1, 2], reason: 'köhnə parol' })
    expect(s.spec.tasks.every((t) => check(s, t.done))).toBe(true)
    s.handover()
    expect(s.outcome().win).toBe(true)
  })
})
