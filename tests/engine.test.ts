import { describe, expect, it } from 'vitest'
import { Sim, type SimOptions } from '../src/sim/engine'
import { searchLogs } from '../src/sim/query'
import type { ScenarioInput } from '../src/sim/schema'
import { zScenario } from '../src/sim/schema'

const mini: ScenarioInput = {
  id: 'mini', order: 0, day: 1, title: 't', level: 'x', brief: 'b', startHour: 9, minutes: 60, playbook: null,
  cast: { v: { pick: 'user', dept: ['Mühasibatlıq'] }, w: { pick: 'user' }, ip: { pick: 'ip' }, dom: { pick: 'from', list: ['pis.example'] }, h: { pick: 'hash' } },
  noise: { web: 1 },
  events: [
    { id: 'in', type: 'login', at: 5, user: '{v}', service: 'mail', target: 'MAIL-01', ip: '{ip}', stolen: true, session: 's1', hostile: true, truth: 'giriş' },
    { id: 'inf', type: 'infect', at: 6, device: '{v.host}' },
    { id: 'spread', type: 'net', at: 20, device: '{v.host}', dst: '{w.ip}', port: 445, via: { device: '{v.host}' }, truth: 'yayılma' },
    { id: 'spread2', type: 'infect', at: 20.5, device: '{w.host}', when: 'happened:spread' },
    { id: 'beacon', type: 'net', at: 7, repeat: { every: 5, count: 8 }, device: '{v.host}', dst: '{ip}', domain: '{dom}', port: 443 },
    { id: 'again', type: 'login', at: 30, user: '{v}', service: 'vpn', target: 'DC-01', ip: '{ip}', stolen: true, hostile: true },
  ],
  evidence: [], goals: [{ id: 'g', label: 'l', why: 'y', when: 'not:x', must: false, phase: 'detect', skill: 'log' }], lose: [], hints: [],
  report: { story: [], why: '', real: '', sample: '' },
}
mini.goals[0]!.when = 'always'
const opt = (seed = 1): SimOptions => ({ seed, campaignSeed: 5 })
const who = (s: Sim, k: string) => s.inst.cast[k] as { id: string; host: string }

describe('mühərrik', () => {
  it('eyni seed eyni dünyanı verir, başqa seed başqasını', () => {
    const a = new Sim(mini, opt()), b = new Sim(mini, opt()), c = new Sim(mini, opt(2))
    a.advance(3600); b.advance(3600); c.advance(3600)
    expect(a.logs).toEqual(b.logs)
    expect(c.logs).not.toEqual(a.logs)
    expect(a.logs.length).toBeGreaterThan(200)
  })
  it('sxem naməlum sahəni rədd edir', () => {
    expect(zScenario.safeParse({ ...mini, artiq: 1 }).success).toBe(false)
  })
  it('təcrid olunmuş cihazdan yayılma mümkün deyil', () => {
    const free = new Sim(mini, opt()); free.advance(1500)
    expect(free.devices[who(free, 'w').host]!.infected).toBe(true)
    for (const type of ['isolate', 'cable', 'powerOff'] as const) {
      const s = new Sim(mini, opt()); s.advance(600)
      expect(s.act({ type, device: who(s, 'v').host }).ok).toBe(true)
      s.advance(900)
      expect(s.devices[who(s, 'w').host]!.infected).toBe(false)
      expect(s.happened.has('spread')).toBe(false)
    }
  })
  it('parol sıfırlananda oğurlanmış parol işləmir, amma açıq sessiya qalır', () => {
    const s = new Sim(mini, opt()); s.advance(600)
    const v = who(s, 'v').id
    s.act({ type: 'resetPw', user: v })
    expect(s.sessionUsable('s1')).toBe(true)
    s.advance(1500)
    expect(s.happened.has('again')).toBe(false)
    expect(searchLogs(s, `user=${v} event=login_failed service=vpn`)).toHaveLength(1)
    s.act({ type: 'killSessions', user: v })
    expect(s.sessionUsable('s1')).toBe(false)
  })
  it('MFA, kilid və IP bloku da girişi dayandırır', () => {
    for (const mk of [(s: Sim) => ({ type: 'mfa', user: who(s, 'v').id }) as const, (s: Sim) => ({ type: 'lock', user: who(s, 'v').id }) as const, (s: Sim) => ({ type: 'blockIp', ip: s.inst.cast.ip as string }) as const]) {
      const s = new Sim(mini, opt()); s.advance(600); s.act(mk(s)); s.advance(1500)
      expect(s.happened.has('again')).toBe(false)
    }
  })
  it('bloklanmış domenə əlaqə logda deny kimi görünür', () => {
    const s = new Sim(mini, opt()); s.advance(500)
    s.act({ type: 'blockDomain', domain: 'pis.example' }); s.advance(900)
    expect(searchLogs(s, 'domain=pis.example event=deny').length).toBeGreaterThan(1)
  })
  it('yaddaşdan təkrar qurulan dünya eynidir', () => {
    const s = new Sim(mini, opt()); s.advance(400)
    s.act({ type: 'lock', user: who(s, 'w').id }); s.advance(330)
    s.act({ type: 'isolate', device: who(s, 'v').host }); s.advance(200)
    const r = Sim.replay(mini, opt(), JSON.parse(JSON.stringify(s.actions)), s.t)
    expect(r.t).toBe(s.t)
    expect(r.logs).toEqual(s.logs)
    expect(r.meters).toEqual(s.meters)
  })
  it('serveri söndürmək işi dayandırır', () => {
    const s = new Sim(mini, opt()); s.act({ type: 'powerOff', device: 'WMS-01' }); s.advance(1200)
    expect(s.meters.business).toBeLessThan(91)
  })
  it('SIEM axtarışı: mənfi, ulduz, sərbəst söz, last', () => {
    const s = new Sim(mini, opt()); s.advance(1200)
    expect(searchLogs(s, 'source=door').every((r) => r.source === 'door')).toBe(true)
    expect(searchLogs(s, 'event=login_* -event=login_success').every((r) => r.event === 'login_failed')).toBe(true)
    expect(searchLogs(s, 'last=5m').every((r) => r.t >= s.t - 300)).toBe(true)
    expect(searchLogs(s, '"giriş"').length).toBeGreaterThan(20)
  })
})
