import type { Sim } from '../src/sim/engine'
import type { Person } from '../src/sim/staff'

type P = (s: Sim, r: (k: string) => string, p: (k: string) => Person) => void
export const until = (s: Sim, min: number) => { if (s.t < min * 60) s.advance(min * 60 - s.t) }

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
}

export function blockEverything(s: Sim) {
  until(s, 2)
  for (const u of Object.keys(s.users)) s.act({ type: 'lock', user: u })
  for (const d of Object.values(s.devices)) if (d.kind !== 'net') s.act({ type: 'isolate', device: d.id })
  for (const g of ['ofis', 'server', 'dmz', 'backup'] as const) s.act({ type: 'cutSeg', seg: g })
  for (const ip of new Set(s.logs.map((l) => l.ip).filter((x): x is string => !!x))) s.act({ type: 'blockIp', ip })
  for (const d of new Set(s.logs.map((l) => l.domain).filter((x): x is string => !!x))) s.act({ type: 'blockDomain', domain: d })
}
