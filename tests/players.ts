import type { Sim } from '../src/sim/engine'
import type { Person } from '../src/sim/staff'

type P = (s: Sim, r: (k: string) => string, p: (k: string) => Person) => void
export const until = (s: Sim, min: number) => { if (s.t < min * 60) s.advance(min * 60 - s.t) }

const close = (s: Sim, m: Record<string, 'real' | 'false'>) => { for (const [ticket, verdict] of Object.entries(m)) s.act({ type: 'closeTicket', ticket, verdict, pins: [1], reason: 'x' }) }

/** Yaxşı oyunçu skriptləri: təhvildən əvvəl gördükləri işlər */
export const GOOD: Record<string, P> = {
  h1: (s, r) => {
    until(s, 12)
    s.act({ type: 'retract', mail: 'phish' })
    s.act({ type: 'blockDomain', domain: r('bad') })
    s.act({ type: 'resetPw', user: r('victim') })
    s.act({ type: 'killSessions', user: r('victim') })
    s.act({ type: 'closeTicket', ticket: 'T-201', verdict: 'real', pins: [1], reason: 'x' })
    s.act({ type: 'closeTicket', ticket: 'T-202', verdict: 'false', pins: [1], reason: 'x' })
    s.act({ type: 'closeTicket', ticket: 'T-203', verdict: 'false', pins: [1], reason: 'x' })
  },
  h2: (s, r) => {
    until(s, 15)
    const u = r('victim')
    s.act({ type: 'resetPw', user: u }); s.act({ type: 'killSessions', user: u }); s.act({ type: 'mfa', user: u })
    s.act({ type: 'blockIp', ip: r('attIp') })
    close(s, { 'T-301': 'false', 'T-302': 'real', 'T-303': 'false' })
  },
  h3: (s, r, p) => {
    until(s, 18)
    const a = p('victim').host!, b = p('second').host!
    s.act({ type: 'isolate', device: a }); s.act({ type: 'isolate', device: b })
    s.act({ type: 'preserve', device: a }); s.act({ type: 'preserve', device: b })
    s.act({ type: 'takeUsb', device: a })
    s.act({ type: 'blockDomain', domain: r('dom') })
    s.act({ type: 'reimage', device: a }); s.act({ type: 'reimage', device: b })
    close(s, { 'T-401': 'false', 'T-402': 'real', 'T-403': 'false' })
  },
  h4: (s, r) => {
    until(s, 12)
    s.act({ type: 'rateLimit', on: true })
    s.act({ type: 'talk', who: 'rehber', node: 'explain', person: true }); s.act({ type: 'talk', who: 'rehber', node: 'scrub', person: true })
    s.act({ type: 'scrub', on: true })
    until(s, 45)
    s.act({ type: 'resetPw', user: 'webadmin' }); s.act({ type: 'killSessions', user: 'webadmin' }); s.act({ type: 'blockIp', ip: r('attIp') })
    close(s, { 'T-501': 'real', 'T-502': 'false', 'T-503': 'false', 'T-504': 'real' })
  },
  h5: (s, r, p) => {
    until(s, 20)
    const c = s.logs.find((l) => l.ev === 'card_out')!
    s.act({ type: 'pin', kind: 'log', key: String(c.id), t: c.t, text: 'x', ev: c.ev })
    s.act({ type: 'preserve', device: p('u').host! })
    s.act({ type: 'lock', user: r('u') })
    s.act({ type: 'talk', who: 'rehber', node: 'fact', person: true }); s.act({ type: 'talk', who: r('hr'), node: 'plan', person: false })
    close(s, { 'T-601': 'real', 'T-602': 'false', 'T-603': 'false' })
  },
  h6: (s, r, p) => {
    until(s, 10)
    s.act({ type: 'cutSeg', seg: 'server' }); s.act({ type: 'cutSeg', seg: 'backup' })
    s.act({ type: 'resetPw', user: 'adm.server' }); s.act({ type: 'killSessions', user: 'adm.server' })
    if (r('door') === 'door_device') { s.act({ type: 'isolate', device: p('eu').host! }); s.act({ type: 'reimage', device: p('eu').host! }) }
    else { s.act({ type: 'resetPw', user: r('acct') }); s.act({ type: 'killSessions', user: r('acct') }) }
    until(s, 16)
    s.act({ type: 'talk', who: 'rehber', node: 'risk', person: true })
    s.act({ type: 'restore', backup: 'FILE-B' })
    s.act({ type: 'joinSeg', seg: 'server' })
    close(s, { 'T-701': 'false', 'T-702': 'real', 'T-703': 'false', 'T-704': 'real' })
  },
  final: (s, r, p) => {
    until(s, 32)
    const v = r('variant'), u = v === 'teref' ? 'tex.servis' : r('victim')
    if (v === 'proses') { s.act({ type: 'isolate', device: p('victim').host! }); s.act({ type: 'blockDomain', domain: r('dom') }) }
    else { s.act({ type: 'resetPw', user: u }); s.act({ type: 'killSessions', user: u }); s.act({ type: 'blockIp', ip: r('attIp') }) }
    close(s, { ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((n) => [`T-80${n}`, 'false' as const])), 'T-809': 'real' })
  },
}

export function blockEverything(s: Sim) {
  until(s, 2)
  for (const u of Object.keys(s.users)) s.act({ type: 'lock', user: u })
  for (const d of Object.values(s.devices)) if (d.kind !== 'net') s.act({ type: 'isolate', device: d.id })
  for (const g of ['ofis', 'server', 'dmz', 'backup'] as const) s.act({ type: 'cutSeg', seg: g })
  for (const ip of new Set(s.logs.map((l) => l.ip).filter((x): x is string => !!x))) s.act({ type: 'blockIp', ip })
  for (const d of new Set(s.logs.map((l) => l.domain).filter((x): x is string => !!x))) s.act({ type: 'blockDomain', domain: d })
}
