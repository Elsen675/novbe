import type { Cond } from './schema'
import type { Sim } from './engine'

type Pred = (s: Sim, a: string, b: string, c: string) => boolean

export const PREDICATES: Record<string, Pred> = {
  always: () => true,
  never: () => false,
  eq: (_, a, b) => a === b,
  happened: (s, id) => s.happened.has(id),
  flag: (s, f) => s.flags.has(f),
  time: (s, m) => s.t >= Number(m) * 60,
  pinned: (s, ev) => s.pins.some((p) => p.ev === ev),
  pinCount: (s, n) => s.pins.length >= Number(n),
  pinnedKey: (s, kind, key) => s.pins.some((p) => p.kind === kind && p.key === key),
  locked: (s, u) => !!s.users[u]?.locked,
  pwReset: (s, u) => s.users[u]?.pwResetAt != null,
  mfa: (s, u) => !!s.users[u]?.mfa,
  /** Oğurlanmış parol artıq işləmir */
  credsDead: (s, u) => { const x = s.users[u]; return !!x && (x.locked || x.pwResetAt != null || x.mfa) },
  sessionAlive: (s, id) => s.sessionUsable(id),
  hostileSession: (s, u) => s.sessions.some((x) => x.user === u && x.hostile && s.sessionUsable(x.id)),
  mailRetracted: (s, id) => !!s.mails.find((m) => m.id === id)?.retracted,
  ipBlocked: (s, ip) => s.blockedIps.has(ip),
  domainBlocked: (s, d) => s.domainBlocked(d),
  offline: (s, d) => !s.online(d),
  poweredOff: (s, d) => !!s.devices[d]?.everOff,
  infected: (s, d) => !!s.devices[d]?.infected,
  encrypted: (s, d) => !!s.devices[d]?.encrypted,
  reimaged: (s, d) => !!s.devices[d]?.reimaged,
  preserved: (s, d) => !!s.devices[d]?.preserved,
  usbTaken: (s, d) => !!s.devices[d]?.usbTaken,
  procAlive: (s, p) => s.procAlive(p),
  segCut: (s, g) => s.cutSegs.has(g as 'ofis'),
  /** IP-dən cihaza yol açıqdır */
  reach: (s, ip, d) => s.reachable(ip, d),
  backupSafe: (s) => s.backupSafe(),
  backupsLeft: (s, srv) => s.backups.some((b) => b.server === srv && !b.wiped && !b.tainted),
  scrub: (s) => s.web.scrubAt !== null,
  rateLimit: (s) => s.web.rateLimit,
  siteOk: (s) => s.web.served > 0.9 && s.online('WEB-01') && !s.cutSegs.has('dmz'),
  closed: (s, id, verdict) => { const t = s.tickets.find((x) => x.id === id); return !!t?.closed && (!verdict || t.closed.verdict === verdict) },
  visited: (s, room) => s.visited.has(room),
  talked: (s, who, node) => s.talked.has(`${who}/${node}`),
  meterBelow: (s, m, n) => s.meters[m as 'business'] < Number(n),
}

export function check(s: Sim, c: Cond): boolean {
  if (typeof c === 'string') {
    const [name = '', a = '', b = '', d = ''] = c.split(':')
    const p = PREDICATES[name]
    if (!p) throw new Error(`Naməlum predikat: ${name}`)
    return p(s, a, b, d)
  }
  if ('all' in c) return c.all.every((x) => check(s, x))
  if ('any' in c) return c.any.some((x) => check(s, x))
  return !check(s, c.not)
}

export function condNames(c: Cond): string[] {
  if (typeof c === 'string') return [c.split(':')[0]!]
  if ('all' in c) return c.all.flatMap(condNames)
  if ('any' in c) return c.any.flatMap(condNames)
  return condNames(c.not)
}
