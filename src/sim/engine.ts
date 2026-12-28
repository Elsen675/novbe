import { COMPANY_DOMAIN } from '../config'
import { check } from './conditions'
import { BENIGN_SITES, atMinutes, instantiate, type Carry, type Instance } from './instantiate'
import { makeNoise } from './noise'
import { Rng, hashSeed } from './rng'
import type { EventSpec, LogSource, Meter, Scenario, ScenarioInput } from './schema'
import { SERVERS, type Person, type Segment } from './staff'

export const TICK = 10 // saniyə (oyun vaxtı)
export const WEB_CAPACITY = 1000

export interface LogRow {
  id: number; t: number; source: LogSource; event: string
  user?: string; host?: string; ip?: string; domain?: string; msg: string
  ev?: string
}
export interface Account { id: string; name: string; dept: string; service: boolean; admin: boolean; locked: boolean; pwResetAt: number | null; mfa: boolean; note?: string }
export interface Session { id: string; user: string; service: string; ip: string; host?: string; geo: string; agent: string; start: number; end: number | null; hostile: boolean; ev?: string }
export interface Device {
  id: string; ip: string; kind: 'pc' | 'server' | 'net'; seg: Segment; label: string; cost: number; owner?: string
  isolated: boolean; cableOut: boolean; off: boolean; everOff: boolean; infected: boolean; encrypted: boolean
  reimaged: boolean; busyUntil: number | null; busyWith?: 'reimage' | 'restore'; preserved: boolean; usb?: string; usbTaken: boolean
}
export interface Mail {
  id: string; t: number; from: string; fromName: string; replyTo: string; ip: string; to: string[]; subject: string; body: string
  spf: string; dkim: string; dmarc: string; links: { text: string; url: string }[]; attachments: { name: string; hash: string }[]
  hostile: boolean; retracted: boolean; ev?: string
}
export interface Proc { key: string; pid: number; device: string; name: string; parent?: string; cmd: string; user: string; hash: string; signed: boolean; path: string; start: number; end: number | null; hostile: boolean; ev?: string }
export interface FileAct { t: number; device: string; path: string; action: string; hash?: string; quarantined: boolean; ev?: string }
export interface NetAct { t: number; device: string; dst: string; domain?: string; port: number; mb: number; proc?: string; blocked: boolean; ev?: string }
export interface Ticket { id: string; t: number; title: string; body: string; prio: string; real: boolean; status: 'new' | 'open' | 'closed'; notes: { t: number; text: string }[]; closed?: { t: number; verdict: 'real' | 'false'; pins: number[]; reason: string } }
export interface Call { id: number; t: number; who: string; text: string; read: boolean }
export interface Flow { key: string; label: string; ips: string; ipCount: number; sample: string[]; agent: string; path: string; rps: number; start: number; end: number; hostile: boolean; ev?: string }
export interface Backup { id: string; server: string; daysAgo: number; tainted: boolean; wiped: boolean; lossData: number; check: null | { done: number } }
export interface TruthRow { t: number; text: string; ok: boolean; ev?: string }
export type PinKind = 'log' | 'mail' | 'proc' | 'file' | 'net' | 'account' | 'device' | 'rep' | 'dialog' | 'look' | 'flow' | 'backup'
export interface Pin { id: number; kind: PinKind; key: string; t: number; text: string; ev?: string }

export type Action =
  | { type: 'lock' | 'unlock' | 'resetPw' | 'killSessions' | 'mfa'; user: string }
  | { type: 'isolate' | 'unisolate' | 'reimage' | 'preserve' | 'cable' | 'plug' | 'powerOff' | 'powerOn' | 'takeUsb'; device: string }
  | { type: 'killProc'; proc: string }
  | { type: 'quarantine'; device: string; hash: string }
  | { type: 'retract'; mail: string }
  | { type: 'blockSender'; from: string }
  | { type: 'blockIp' | 'unblockIp'; ip: string }
  | { type: 'blockDomain' | 'unblockDomain'; domain: string }
  | { type: 'cutSeg' | 'joinSeg'; seg: Segment }
  | { type: 'rateLimit' | 'scrub'; on: boolean }
  | { type: 'verifyBackup'; backup: string }
  | { type: 'restore'; backup: string }
  | { type: 'takeTicket'; ticket: string }
  | { type: 'noteTicket'; ticket: string; text: string }
  | { type: 'closeTicket'; ticket: string; verdict: 'real' | 'false'; pins: number[]; reason: string }
  | { type: 'reopenTicket'; ticket: string }
  | { type: 'pin'; kind: PinKind; key: string; t: number; text: string; ev?: string }
  | { type: 'unpin'; pin: number }
  | { type: 'talk'; who: string; node: string; person: boolean }
  | { type: 'readCall'; call: number }
  | { type: 'visit'; room: string }
  | { type: 'look'; device: string }
  | { type: 'hint' }
  | { type: 'handover' }
export type LoggedAction = Action & { at: number }

export interface GoalResult { id: string; label: string; why: string; ok: boolean; must: boolean; skipped: boolean; phase: string; skill: string }
export interface Outcome { win: boolean; loseText: string | null; goals: GoalResult[]; carry: Carry; meters: Record<Meter, number> }

export interface SimOptions { seed: number; campaignSeed: number; carry?: Carry; meters?: Record<Meter, number> }

interface Queued { t: number; n: number; e: EventSpec; rep: number }

const SERVICE_ACCOUNTS: Omit<Account, 'locked' | 'pwResetAt' | 'mfa'>[] = [
  { id: 'svc.backup', name: 'Ehtiyat nüsxə xidməti', dept: 'Xidmət hesabı', service: true, admin: false },
  { id: 'svc.scan', name: 'Skaner qovluğu xidməti', dept: 'Xidmət hesabı', service: true, admin: false },
  { id: 'webadmin', name: 'Sayt idarəetməsi', dept: 'Xidmət hesabı', service: true, admin: true },
  { id: 'adm.server', name: 'Server administratoru', dept: 'Xidmət hesabı', service: true, admin: true },
  { id: 'tex.servis', name: 'Kassa avadanlığı təchizatçısı', dept: 'Kənar podratçı', service: true, admin: false },
]

export class Sim {
  readonly spec: Scenario
  readonly inst: Instance
  readonly staff: Person[]
  readonly opts: SimOptions
  t = 0
  over = false
  handedOver = false
  loseText: string | null = null
  logs: LogRow[] = []
  mails: Mail[] = []
  users: Record<string, Account> = {}
  devices: Record<string, Device> = {}
  sessions: Session[] = []
  procs: Proc[] = []
  files: FileAct[] = []
  nets: NetAct[] = []
  tickets: Ticket[] = []
  calls: Call[] = []
  flows: Flow[] = []
  backups: Backup[] = []
  truth: TruthRow[] = []
  pins: Pin[] = []
  actions: LoggedAction[] = []
  meters: Record<Meter, number>
  meterLog: { t: number; business: number; data: number; trust: number }[] = []
  flags = new Set<string>()
  happened = new Set<string>()
  visited = new Set<string>()
  talked = new Set<string>()
  looked = new Set<string>()
  blockedIps = new Set<string>()
  blockedDomains = new Set<string>()
  blockedSenders = new Set<string>()
  cutSegs = new Set<Segment>()
  web = { rateLimit: false, scrubAt: null as number | null, load: 0, served: 1 }
  hints: { index: number; level: number; t: number; text: string }[] = []
  private queue: Queued[] = []
  private qi = 0
  private n = 0
  private logId = 0
  private pinId = 0
  private pid = 2000

  constructor(input: ScenarioInput, opts: SimOptions) {
    this.opts = opts
    this.inst = instantiate(input, opts.seed, opts.campaignSeed, opts.carry ?? {})
    this.spec = this.inst.spec
    this.staff = this.inst.staff
    this.meters = { ...(opts.meters ?? { business: 100, data: 100, trust: 100 }) }
    const rng = new Rng(hashSeed('time', this.spec.id, opts.seed))
    for (const p of this.staff)
      this.users[p.id] = { id: p.id, name: p.name, dept: p.dept, service: false, admin: false, locked: false, pwResetAt: null, mfa: false }
    for (const a of SERVICE_ACCOUNTS) this.users[a.id] = { ...a, locked: false, pwResetAt: null, mfa: false }
    const blank = { isolated: false, cableOut: false, off: false, everOff: false, infected: false, encrypted: false, reimaged: false, busyUntil: null, preserved: false, usbTaken: false }
    for (const s of SERVERS) this.devices[s.id] = { ...s, ...blank }
    for (const p of this.staff)
      if (p.host) this.devices[p.host] = { id: p.host, ip: p.ip!, kind: 'pc', seg: 'ofis', label: p.name, cost: 0.035, owner: p.id, ...blank }
    this.seedProcesses(rng)
    this.backups = this.spec.backups.map((b) => ({ ...b, wiped: false, check: null }))
    for (const e of this.spec.events) this.enqueueSpec(e, rng)
    for (const e of makeNoise(this.inst, new Rng(hashSeed('noise', this.spec.id, opts.seed)))) this.enqueueSpec(e, rng)
    this.queue.sort((a, b) => a.t - b.t || a.n - b.n)
    this.runQueue(0)
    // Tarix hissəsinin göstəricilərə təsiri yoxdur, növbə təzə başlayır.
    this.meters = { ...(opts.meters ?? { business: 100, data: 100, trust: 100 }) }
    this.meterLog.push({ t: 0, ...this.meters })
  }

  // ---------- növbə (event queue) ----------
  private enqueueSpec(e: EventSpec, rng: Rng) {
    const jit = (j?: number) => (j ? (rng.next() * 2 - 1) * j : 0)
    const start = atMinutes(e.at) + jit(e.jitter)
    if (e.type === 'spray') {
      const { type: _t, count: n, minutes, skip, repeat: _r, truth, ...rest } = e
      const who = rng.shuffle(this.staff.filter((p) => !skip.includes(p.id))).slice(0, n)
      who.forEach((p, i) =>
        this.queue.push({ t: Math.round((start + (i * minutes) / n) * 60) + rng.int(0, 5), n: this.n++, rep: i, e: { ...rest, type: 'login', user: p.id, ok: false, reason: 'bad_password', stolen: false, truth: i ? undefined : truth } }),
      )
      return
    }
    const count = e.repeat?.count ?? 1
    for (let i = 0; i < count; i++) {
      const min = start + (e.repeat ? i * e.repeat.every + jit(e.repeat.jitter) : 0)
      this.queue.push({ t: Math.round(min * 60), n: this.n++, e, rep: i })
    }
  }
  private insert(t: number, e: EventSpec) {
    const q = { t, n: this.n++, e, rep: 0 }
    let i = this.qi
    while (i < this.queue.length && this.queue[i]!.t <= t) i++
    this.queue.splice(i, 0, q)
  }
  private runQueue(until: number) {
    while (this.qi < this.queue.length && this.queue[this.qi]!.t <= until) {
      const q = this.queue[this.qi++]!
      this.fire(q.e, q.t, q.rep)
    }
  }

  // ---------- saat ----------
  tick() {
    if (this.over) return
    this.t += TICK
    this.runQueue(this.t)
    for (const d of Object.values(this.devices)) if (d.busyUntil !== null && d.busyUntil <= this.t) this.finishBusy(d)
    this.updateWeb()
    const drain = this.drainPerMinute() * (TICK / 60)
    this.change({ business: -drain })
    if (this.t % 300 === 0) this.meterLog.push({ t: this.t, ...this.meters })
    this.checkEnd()
  }
  advance(seconds: number) {
    const end = this.t + seconds
    while (!this.over && this.t < end) this.tick()
  }
  private checkEnd() {
    for (const m of ['business', 'data', 'trust'] as const)
      if (this.meters[m] <= 0 && !this.spec.tutorial)
        return this.finish({ business: 'Şirkətin işi tam dayandı. Anbar, satış və ödənişlər işləmir.', data: 'Şirkət məlumatlarının çoxu itib və ya kənara çıxıb.', trust: 'Rəhbərlik və işçilər təhlükəsizlik komandasına daha inanmır. Səni növbədən çıxardılar.' }[m])
    for (const l of this.spec.lose) if (check(this, l.when)) return this.finish(l.text)
    if (this.t >= this.spec.minutes * 60) this.finish(null)
  }
  private finish(lose: string | null) {
    this.loseText = lose
    this.over = true
    if (!lose && !this.spec.tutorial) this.change({ trust: -1.5 * this.tickets.filter((k) => !k.closed).length })
    this.meterLog.push({ t: this.t, ...this.meters })
  }
  change(m: Partial<Record<Meter, number>>) {
    for (const k of ['business', 'data', 'trust'] as const) {
      const d = m[k]
      if (d) this.meters[k] = Math.max(0, Math.min(100, this.meters[k] + d))
    }
  }

  // ---------- dünyanın fizikası ----------
  /** Cihaz şəbəkədə görünür və işləyir */
  online(id: string): boolean {
    const d = this.devices[id]
    return !!d && !d.isolated && !d.cableOut && !d.off && d.busyWith === undefined
  }
  segOf(ip: string): Segment | 'internet' {
    if (!ip.startsWith('10.')) return 'internet'
    return Object.values(this.devices).find((d) => d.ip === ip)?.seg ?? 'ofis'
  }
  hostOf(ip: string): Device | undefined {
    return Object.values(this.devices).find((d) => d.ip === ip)
  }
  /** İki nöqtə arasında yol varmı: ayrılmış seqment yalnız öz içində işləyir */
  reachable(srcIp: string, dstId: string): boolean {
    const dst = this.devices[dstId]
    if (!dst) return true
    if (!this.online(dstId)) return false
    const a = this.segOf(srcIp)
    return a === dst.seg || (!this.cutSegs.has(dst.seg) && !(a !== 'internet' && this.cutSegs.has(a)))
  }
  sessionUsable(id: string): boolean {
    const s = this.sessions.find((x) => x.id === id)
    if (!s || s.end !== null) return false
    if (this.users[s.user]?.locked || this.blockedIps.has(s.ip)) return false
    if (s.host && !this.online(s.host)) return false
    return true
  }
  procAlive(key: string): boolean {
    return this.procs.some((p) => p.key === key && p.end === null && !this.devices[p.device]?.off && !this.devices[p.device]?.busyWith)
  }
  domainBlocked(d: string): boolean {
    for (const b of this.blockedDomains) if (d === b || d.endsWith(`.${b}`)) return true
    return false
  }
  backupSafe(): boolean {
    return this.cutSegs.has('backup') || !this.online('BKP-01')
  }
  isLegitDomain(d: string): boolean {
    return BENIGN_SITES.some((s) => s.domain === d) || d.endsWith(COMPANY_DOMAIN) || this.spec.reputation.some((r) => r.kind === 'domain' && r.key === d && r.verdict === 'clean')
  }
  isLegitIp(ip: string): boolean {
    return ip.startsWith('10.') || BENIGN_SITES.some((s) => s.ip === ip) || this.spec.reputation.some((r) => r.kind === 'ip' && r.key === ip && r.verdict === 'clean')
  }

  /** Dayanan işin dəqiqəlik qiyməti */
  drainPerMinute(): number {
    let c = 0
    for (const d of Object.values(this.devices)) {
      const segDown = d.kind === 'server' && this.cutSegs.has(d.seg)
      if (!this.online(d.id) || d.encrypted || segDown) c += d.cost
    }
    if (this.cutSegs.has('ofis')) c += 1
    for (const u of Object.values(this.users)) if (u.locked) c += u.service ? 0.08 : 0.05
    for (const d of this.blockedDomains) if (this.isLegitDomain(d)) c += 0.15
    for (const ip of this.blockedIps) if (this.isLegitIp(ip)) c += 0.15
    if (this.online('WEB-01') && !this.cutSegs.has('dmz')) c += (1 - this.web.served) * 1.5
    return c
  }

  flowRps(f: Flow): number {
    if (this.t < f.start || this.t > f.end || this.cutSegs.has('dmz') || !this.online('WEB-01')) return 0
    const blocked = f.sample.filter((ip) => this.blockedIps.has(ip)).length
    let r = f.rps * (1 - blocked / f.ipCount)
    if (f.hostile && this.web.rateLimit) r *= 0.45
    if (f.hostile && this.web.scrubAt !== null && this.t - this.web.scrubAt >= 180) r *= 0.06
    return Math.round(r)
  }
  private updateWeb() {
    const load = 180 + this.flows.reduce((s, f) => s + this.flowRps(f), 0)
    this.web.load = load
    this.web.served = Math.min(1, WEB_CAPACITY / load)
  }

  // ---------- loglar: yalnız hadisə xəttindən yaranır ----------
  private log(t: number, source: LogSource, event: string, f: Omit<LogRow, 'id' | 't' | 'source' | 'event'>) {
    this.logs.push({ id: ++this.logId, t, source, event, ...f })
  }

  private fire(e: EventSpec, t: number, rep: number) {
    if (e.when && !check(this, e.when)) return
    const v = e.via
    const srcOk =
      (!v?.session || this.sessionUsable(v.session)) &&
      (!v?.device || this.online(v.device)) &&
      (!v?.proc || this.procAlive(v.proc)) &&
      (!v?.user || !this.users[v.user]?.locked) &&
      (!v?.mail || !this.mails.find((m) => m.id === v.mail)?.retracted)
    let ok = srcOk
    // Sessiya ilə uzaqdan hərəkət: hədəf cihaza yol olmalıdır
    if (ok && v?.session && 'device' in e && e.device) {
      const s = this.sessions.find((x) => x.id === v.session)!
      ok = this.reachable(s.ip, e.device)
    }
    if (ok) ok = this.apply(e, t, rep)
    if (e.truth && (rep === 0 || !this.truth.some((r) => r.ev === e.id && r.ok === ok))) this.truth.push({ t, text: e.truth, ok, ev: e.id })
    if (!ok) return
    if (e.id) this.happened.add(e.id)
    if (e.sets) this.flags.add(e.sets)
    if (e.meters) this.change(e.meters)
  }

  /** true: addım baş tutdu; false: dünya onu dayandırdı */
  private apply(e: EventSpec, t: number, rep: number): boolean {
    const ev = e.id
    const hostile = !!e.hostile
    switch (e.type) {
      case 'login': {
        const dev = e.device ? this.devices[e.device] : undefined
        if (e.device && !this.online(e.device)) return false
        const ip = e.ip ?? dev?.ip ?? '10.0.10.5'
        const base = { user: e.user, host: e.target ?? e.device, ip, ev }
        const u = this.users[e.user]
        if (!u) throw new Error(`Hesab yoxdur: ${e.user}`)
        const geo = e.geo ?? (ip.startsWith('10.') ? 'daxili şəbəkə' : 'xarici')
        if (this.blockedIps.has(ip)) {
          this.log(t, 'firewall', 'deny', { ip, host: e.target, ev, msg: `action=deny rule=blocklist src=${ip} service=${e.service}` })
          return false
        }
        if (e.target && !this.reachable(ip, e.target)) return false
        let reason = e.ok ? null : e.reason
        if (e.ok) {
          if (u.locked) reason = 'account_locked'
          else if (e.stolen && u.pwResetAt !== null) reason = 'bad_password'
          else if (e.stolen && u.mfa) reason = 'mfa_denied'
        }
        const agent = e.agent ?? 'Windows'
        if (reason) {
          this.log(t, 'auth', 'login_failed', { ...base, msg: `service=${e.service} result=fail reason=${reason} geo="${geo}" agent="${agent}"` })
          return !e.ok
        }
        this.log(t, 'auth', 'login_success', { ...base, msg: `service=${e.service} result=ok geo="${geo}" agent="${agent}"` })
        const id = e.session ? (rep ? `${e.session}#${rep}` : e.session) : `s${this.logId}`
        this.sessions.push({ id, user: e.user, service: e.service, ip, host: e.device, geo, agent, start: t, end: null, hostile, ev })
        return true
      }
      case 'mail': {
        const dom = e.from.split('@')[1] ?? ''
        const to = this.expandTo(e.to)
        const base = { user: to.length === 1 ? to[0] : undefined, host: 'MAIL-01', ip: e.ip, domain: dom, ev }
        const desc = `from=<${e.from}> rcpt=${to.length} subject="${e.subject}" spf=${e.spf} dkim=${e.dkim} dmarc=${e.dmarc}`
        if (this.blockedSenders.has(e.from) || this.blockedSenders.has(dom) || this.domainBlocked(dom)) {
          this.log(t, 'mail', 'mail_rejected', { ...base, msg: desc })
          return false
        }
        this.log(t, 'mail', 'mail_delivered', { ...base, msg: desc })
        this.mails.push({
          id: e.mail, t, from: e.from, fromName: e.fromName, replyTo: e.replyTo ?? e.from, ip: e.ip, to, subject: e.subject, body: e.body,
          spf: e.spf, dkim: e.dkim, dmarc: e.dmarc, links: e.links, attachments: e.attachments, hostile, retracted: false, ev,
        })
        return true
      }
      case 'web': {
        const p = this.staff.find((x) => x.id === e.user)
        const host = e.fromIp ? undefined : (p?.host ?? undefined)
        if (host && !this.online(host)) return false
        const ip = e.fromIp ?? p?.ip ?? '10.0.50.250'
        const blocked = this.domainBlocked(e.domain) || this.blockedIps.has(e.ip)
        const base = { user: e.user, host, ip, domain: e.domain, ev }
        this.log(t, 'proxy', blocked ? 'web_blocked' : e.mb >= 100 ? 'upload' : 'web_request', {
          ...base, msg: `${e.method} https://${e.domain}${e.path} dst=${e.ip} ${e.method === 'POST' ? 'sent' : 'received'}=${e.mb}MB status=${blocked ? 403 : 200}`,
        })
        if (host) this.nets.push({ t, device: host, dst: e.ip, domain: e.domain, port: 443, mb: e.mb, proc: 'browser.exe', blocked, ev })
        return !blocked
      }
      case 'proc': {
        const d = this.devices[e.device]
        if (!d || d.off || d.busyWith) return false
        if (this.files.some((f) => f.device === e.device && f.hash === e.hash && f.quarantined)) return false
        const parent = e.parent ? this.procs.find((p) => p.key === e.parent) : undefined
        this.procs.push({ key: e.proc, pid: (this.pid += 4), device: e.device, name: e.name, parent: e.parent, cmd: e.cmd, user: e.user, hash: e.hash, signed: e.signed, path: e.path ?? `C:\\Program Files\\${e.name}`, start: t, end: null, hostile, ev })
        this.log(t, 'edr', 'process_start', { user: e.user, host: e.device, ip: d.ip, ev, msg: `image=${e.name} parent=${parent?.name ?? 'service-host.exe'} signed=${e.signed ? 'yes' : 'no'} sha=${e.hash.slice(0, 12)} cmd="${e.cmd}"` })
        return true
      }
      case 'file': {
        const d = this.devices[e.device]
        if (!d || d.off) return false
        this.files.push({ t, device: e.device, path: e.path, action: e.action, hash: e.hash, quarantined: false, ev })
        this.log(t, 'edr', `file_${e.action}`, { user: e.user, host: e.device, ip: d.ip, ev, msg: `path="${e.path}"${e.hash ? ` sha=${e.hash.slice(0, 12)}` : ''}` })
        return true
      }
      case 'net': {
        const d = this.devices[e.device]
        if (!d || d.off || d.cableOut || d.busyWith) return false
        const dst = this.hostOf(e.dst)
        const base = { user: e.user, host: e.device, ip: e.dst, domain: e.domain, ev }
        const msg = `src=${d.ip} dst=${e.dst} port=${e.port} sent=${e.mb}MB${e.what ? ` info="${e.what}"` : ''}`
        const denied = d.isolated ? 'host_isolated' : this.blockedIps.has(e.dst) || (e.domain && this.domainBlocked(e.domain)) ? 'blocklist' : dst ? (this.reachable(d.ip, dst.id) ? null : 'unreachable') : this.cutSegs.has(d.seg) ? 'segment_cut' : null
        this.nets.push({ t, device: e.device, dst: e.dst, domain: e.domain, port: e.port, mb: e.mb, proc: this.procs.find((p) => p.key === e.proc)?.name, blocked: !!denied, ev })
        this.log(t, 'firewall', denied ? 'deny' : 'allow', { ...base, msg: denied ? `${msg} reason=${denied}` : msg })
        return !denied
      }
      case 'usb': {
        const d = this.devices[e.device]
        if (!d || d.off) return false
        d.usb = e.label
        this.log(t, 'edr', 'usb_connected', { user: e.user, host: e.device, ip: d.ip, ev, msg: `class=storage label="${e.label}" serial=${e.serial}` })
        return true
      }
      case 'card': {
        const p = this.staff.find((x) => x.id === e.user)
        this.log(t, 'door', e.ok ? 'card_ok' : 'card_denied', { user: e.user, ev, msg: `door="${e.door}" holder="${p?.name ?? e.user}" result=${e.ok ? 'open' : 'denied'}` })
        return true
      }
      case 'log':
        this.log(t, e.source, e.event, { user: e.user, host: e.host, ip: e.ip, domain: e.domain, msg: e.msg, ev })
        return true
      case 'ticket':
        if (this.tickets.some((k) => k.id === e.ticket)) return false
        this.tickets.push({ id: e.ticket, t, title: e.title, body: e.body, prio: e.prio, real: e.real, status: 'new', notes: [] })
        return true
      case 'call':
        this.calls.push({ id: this.calls.length + 1, t, who: e.who, text: e.text, read: false })
        return true
      case 'infect': {
        const d = this.devices[e.device]
        if (!d || !this.online(e.device)) return false
        d.infected = true
        d.reimaged = false
        return true
      }
      case 'encrypt': {
        const d = this.devices[e.device]
        if (!d || !this.online(e.device) || d.encrypted) return false
        d.encrypted = true
        this.log(t, 'server', 'service_down', { host: d.id, ip: d.ip, ev, msg: `service=${d.id} status=failed error="files unreadable, extension changed to .kilid"` })
        return true
      }
      case 'wipeBackups': {
        if (this.backupSafe()) {
          this.log(t, 'backup', 'connection_failed', { host: 'BKP-01', ip: '10.0.30.10', ev, msg: 'request=delete_all result=unreachable' })
          return false
        }
        for (const b of this.backups) if (e.server === '*' || b.server === e.server) b.wiped = true
        this.log(t, 'backup', 'backup_deleted', { host: 'BKP-01', ip: '10.0.30.10', ev, msg: `request=delete_all scope=${e.server} result=ok` })
        return true
      }
      case 'traffic':
        this.flows.push({ key: e.flow, label: e.label, ips: e.ips, ipCount: e.ipCount, sample: e.sample, agent: e.agent, path: e.path, rps: e.rps, start: t, end: t + e.minutes * 60, hostile, ev })
        return true
      case 'step':
        return true
      case 'spray':
        return false // enqueueSpec ayrı-ayrı girişlərə açır
    }
  }

  private expandTo(to: string[]): string[] {
    return to.flatMap((x) => {
      if (x === '*desk') return this.staff.filter((p) => p.desk !== null).map((p) => p.id)
      if (x.startsWith('*')) return this.staff.filter((p) => p.dept === x.slice(1)).map((p) => p.id)
      return [x]
    })
  }

  private seedProcesses(rng: Rng) {
    const H = ['explorer.exe', 'browser.exe', 'mailclient.exe', 'cedvel.exe', 'edr-agent.exe'].map((n) => ({ n, h: new Rng(hashSeed(n)).hex(32) }))
    for (const d of Object.values(this.devices)) {
      if (d.kind === 'net') continue
      const list = d.kind === 'pc' ? H : [H[4]!, { n: 'service-host.exe', h: new Rng(7).hex(32) }]
      list.forEach((p, i) => {
        if (d.kind === 'pc' && i === 3 && rng.chance(0.4)) return
        this.procs.push({
          key: `${d.id}/${p.n}`, pid: (this.pid += rng.int(1, 9) * 4), device: d.id, name: p.n, parent: d.kind === 'pc' && i > 0 && i < 4 ? `${d.id}/explorer.exe` : undefined,
          cmd: p.n, user: d.kind === 'pc' && i < 4 ? d.owner! : 'SYSTEM', hash: p.h, signed: true, path: `C:\\Program Files\\${p.n}`, start: -3600 * 2 + i * 60, end: null, hostile: false,
        })
      })
    }
  }

  private finishBusy(d: Device) {
    const what = d.busyWith
    d.busyUntil = null
    d.busyWith = undefined
    if (what === 'reimage') {
      d.infected = false
      d.encrypted = false
      d.reimaged = true
      d.isolated = false
      for (const p of this.procs) if (p.device === d.id && p.end === null && p.hostile) p.end = this.t
      this.log(this.t, 'edr', 'host_reimaged', { host: d.id, ip: d.ip, msg: 'os=clean agent=ok' })
      return
    }
    const r = this.restoring.get(d.id)
    this.restoring.delete(d.id)
    d.encrypted = false
    this.flags.add('restored')
    this.log(this.t, 'backup', 'restore_completed', { host: d.id, ip: d.ip, msg: `backup=${r?.id ?? '?'} status=ok` })
    if (r?.lossData) this.change({ data: -r.lossData })
    const foothold = this.spec.foothold && check(this, this.spec.foothold)
    if (r?.tainted || foothold) {
      this.insert(this.t + 7 * 60, {
        type: 'encrypt', at: 0, device: d.id, hostile: true, id: 'reencrypt', meters: { data: -12, trust: -10 },
        truth: r?.tainted ? `${d.id} yoluxmuş nüsxədən bərpa olunmuşdu, gizli proqram yenidən işə düşdü` : `Giriş yolu açıq idi, ${d.id} bərpadan sonra yenidən şifrələndi`,
      })
    }
  }
  private restoring = new Map<string, Backup>()

  // ---------- oyunçunun hərəkətləri ----------
  act(a: Action): { ok: boolean; msg: string } {
    if (this.over) return { ok: false, msg: 'Növbə bitib.' }
    const r = this.doAct(a)
    if (r.ok) this.actions.push({ ...a, at: this.t })
    return r
  }
  private doAct(a: Action): { ok: boolean; msg: string } {
    const ok = (msg = '') => ({ ok: true, msg })
    const no = (msg: string) => ({ ok: false, msg })
    const soc = (event: string, f: Omit<LogRow, 'id' | 't' | 'source' | 'event' | 'msg'>, source: LogSource = 'auth') => this.log(this.t, source, event, { ...f, msg: 'by=soc.analyst' })
    switch (a.type) {
      case 'lock': case 'unlock': case 'resetPw': case 'killSessions': case 'mfa': {
        const u = this.users[a.user]
        if (!u) return no('Belə hesab yoxdur.')
        const bad = this.sessions.some((s) => s.user === u.id && s.hostile)
        if (a.type === 'lock') { if (u.locked) return no('Hesab artıq kilidlidir.'); u.locked = true; soc('account_locked', { user: u.id }); if (!bad) this.change({ trust: -0.5 }); return ok('Hesab kilidləndi. İşçi daha heç nəyə girə bilmir.') }
        if (a.type === 'unlock') { if (!u.locked) return no('Hesab açıqdır.'); u.locked = false; soc('account_unlocked', { user: u.id }); return ok('Hesab açıldı.') }
        if (a.type === 'resetPw') { u.pwResetAt = this.t; soc('password_reset', { user: u.id }); if (!bad) this.change({ trust: -0.6 }); return ok('Parol sıfırlandı. Açıq sessiyalar öz-özünə bağlanmır.') }
        if (a.type === 'mfa') { if (u.mfa) return no('MFA artıq tələb olunur.'); u.mfa = true; soc('mfa_required', { user: u.id }); return ok('Növbəti girişdən MFA tələb olunacaq.') }
        const live = this.sessions.filter((s) => s.user === u.id && s.end === null)
        if (!live.length) return no('Açıq sessiya yoxdur.')
        for (const s of live) s.end = this.t
        soc('sessions_revoked', { user: u.id })
        if (!bad) this.change({ trust: -0.2 })
        return ok(`${live.length} sessiya bağlandı.`)
      }
      case 'isolate': case 'unisolate': case 'reimage': case 'preserve': case 'cable': case 'plug': case 'powerOff': case 'powerOn': case 'takeUsb': {
        const d = this.devices[a.device]
        if (!d) return no('Belə cihaz yoxdur.')
        const f = { host: d.id, ip: d.ip }
        if (d.busyWith) return no('Cihazda başqa iş gedir, bitməsini gözlə.')
        switch (a.type) {
          case 'isolate': if (d.kind === 'net') return no('Bu cihazda EDR agenti yoxdur.'); if (d.isolated) return no('Artıq təcrid olunub.'); d.isolated = true; soc('host_isolated', f, 'edr'); return ok('Cihaz şəbəkədən təcrid olundu, amma işləyir. Yaddaşdakı dəlil qalır.')
          case 'unisolate': if (!d.isolated) return no('Təcrid olunmayıb.'); d.isolated = false; soc('host_released', f, 'edr'); return ok('Cihaz yenidən şəbəkədədir.')
          case 'cable': if (d.cableOut) return no('Kabel çıxarılıb.'); d.cableOut = true; this.log(this.t, 'firewall', 'link_down', { ...f, msg: `port=${d.id} link=down` }); return ok('Şəbəkə kabeli çıxarıldı.')
          case 'plug': if (!d.cableOut) return no('Kabel yerindədir.'); d.cableOut = false; this.log(this.t, 'firewall', 'link_up', { ...f, msg: `port=${d.id} link=up` }); return ok('Kabel yerinə taxıldı.')
          case 'powerOff':
            if (d.off) return no('Artıq sönülüdür.')
            d.off = true; d.everOff = true
            this.log(this.t, 'server', 'power_off', { ...f, msg: 'state=off' })
            if (d.infected && !d.preserved) this.change({ trust: -4 })
            return ok('Cihaz söndürüldü. Yaddaşındakı hər şey silindi.')
          case 'powerOn': if (!d.off) return no('Cihaz işləyir.'); d.off = false; this.log(this.t, 'server', 'power_on', { ...f, msg: 'state=on' }); return ok('Cihaz yandırıldı.')
          case 'takeUsb': if (!d.usb || d.usbTaken) return no('Burada fləşka yoxdur.'); d.usbTaken = true; return ok('Fləşkanı dəlil paketinə qoydun. Heç bir kompüterə taxma.')
          case 'preserve': if (d.preserved) return no('Dəlil artıq toplanıb.'); if (d.off) return no('Cihaz sönülüdür, yaddaşda heç nə qalmayıb.'); d.preserved = true; soc('evidence_collected', f, 'edr'); return ok('Yaddaşın və logların surəti götürüldü.')
          case 'reimage':
            if (d.kind !== 'pc') return no('Server belə qurulmur, ehtiyat nüsxədən bərpa olunur.')
            if (d.off) return no('Əvvəl cihazı yandır.')
            d.busyWith = 'reimage'; d.busyUntil = this.t + 15 * 60
            if (d.infected && !d.preserved) this.change({ trust: -2 })
            soc('reimage_started', f, 'edr')
            return ok('Təmiz quraşdırma başladı, 15 dəqiqə çəkəcək.')
        }
        return no('')
      }
      case 'killProc': {
        const p = this.procs.find((x) => x.key === a.proc && x.end === null)
        if (!p) return no('Proses işləmir.')
        p.end = this.t
        this.log(this.t, 'edr', 'process_killed', { host: p.device, msg: `image=${p.name} pid=${p.pid} by=soc.analyst` })
        if (!p.hostile) this.change({ trust: -1 })
        return ok('Proses dayandırıldı. Fayl diskdə qalırsa, yenidən işə düşə bilər.')
      }
      case 'quarantine': {
        const fs = this.files.filter((f) => f.device === a.device && f.hash === a.hash && !f.quarantined)
        if (!fs.length) return no('Fayl tapılmadı.')
        for (const f of fs) f.quarantined = true
        this.log(this.t, 'edr', 'file_quarantined', { host: a.device, msg: `sha=${a.hash.slice(0, 12)} by=soc.analyst` })
        return ok('Fayl karantinə alındı.')
      }
      case 'retract': {
        const m = this.mails.find((x) => x.id === a.mail)
        if (!m || m.retracted) return no('Məktub artıq qutularda yoxdur.')
        m.retracted = true
        this.log(this.t, 'mail', 'mail_retracted', { host: 'MAIL-01', domain: m.from.split('@')[1], msg: `subject="${m.subject}" rcpt=${m.to.length} by=soc.analyst` })
        if (!m.hostile) this.change({ trust: -3 })
        return ok(`Məktub ${m.to.length} qutudan geri çəkildi.`)
      }
      case 'blockSender':
        if (this.blockedSenders.has(a.from)) return no('Artıq bloklanıb.')
        this.blockedSenders.add(a.from)
        if (!this.mails.some((m) => m.hostile && (m.from === a.from || m.from.endsWith('@' + a.from)))) this.change({ trust: -2 })
        return ok('Bu göndərəndən gələn yeni məktublar qəbul olunmayacaq. Köhnələr qutularda qalır.')
      case 'blockIp':
        if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(a.ip)) return no('IP ünvanı düzgün yazılmayıb.')
        if (this.blockedIps.has(a.ip)) return no('Artıq bloklanıb.')
        this.blockedIps.add(a.ip); soc('rule_added', { ip: a.ip }, 'firewall'); return ok('Qayda əlavə olundu.')
      case 'unblockIp': return this.blockedIps.delete(a.ip) ? ok('Qayda silindi.') : no('Belə qayda yoxdur.')
      case 'blockDomain':
        if (!/^[a-z0-9.-]+\.[a-z]+$/.test(a.domain)) return no('Domen düzgün yazılmayıb.')
        if (this.blockedDomains.has(a.domain)) return no('Artıq bloklanıb.')
        this.blockedDomains.add(a.domain); soc('rule_added', { domain: a.domain }, 'firewall'); return ok('Qayda əlavə olundu.')
      case 'unblockDomain': return this.blockedDomains.delete(a.domain) ? ok('Qayda silindi.') : no('Belə qayda yoxdur.')
      case 'cutSeg': if (this.cutSegs.has(a.seg)) return no('Artıq ayrılıb.'); this.cutSegs.add(a.seg); this.log(this.t, 'firewall', 'segment_cut', { msg: `segment=${a.seg} by=soc.analyst` }); return ok('Seqment qalan şəbəkədən ayrıldı.')
      case 'joinSeg': if (!this.cutSegs.delete(a.seg)) return no('Seqment ayrılmayıb.'); this.log(this.t, 'firewall', 'segment_joined', { msg: `segment=${a.seg} by=soc.analyst` }); return ok('Seqment yenidən qoşuldu.')
      case 'rateLimit': this.web.rateLimit = a.on; this.updateWeb(); this.log(this.t, 'firewall', 'rate_limit', { host: 'WEB-01', msg: `state=${a.on ? 'on' : 'off'} by=soc.analyst` }); return ok(a.on ? 'Hər ünvandan gələn sorğu sayı məhdudlaşdırıldı.' : 'Sürət limiti söndürüldü.')
      case 'scrub':
        if (a.on && !this.flags.has('scrub_ok')) return no('Bu xidmət ödənişlidir. Rəhbərin razılığı lazımdır.')
        this.web.scrubAt = a.on ? this.t : null
        this.log(this.t, 'firewall', 'ddos_protection', { host: 'WEB-01', msg: `state=${a.on ? 'on' : 'off'} by=soc.analyst` })
        return ok(a.on ? 'Trafik qoruma xidmətinə yönləndirilir, 3 dəqiqəyə təsir edəcək.' : 'Trafik birbaşa gəlir.')
      case 'verifyBackup': {
        const b = this.backups.find((x) => x.id === a.backup)
        if (!b || b.wiped) return no('Nüsxə yoxdur.')
        if (b.check) return no('Yoxlama başlayıb və ya bitib.')
        b.check = { done: this.t + 4 * 60 }
        return ok('Bütövlük yoxlaması başladı, 4 dəqiqə çəkəcək.')
      }
      case 'restore': {
        const b = this.backups.find((x) => x.id === a.backup)
        const d = b && this.devices[b.server]
        if (!b || !d || b.wiped) return no('Nüsxə yoxdur.')
        if (d.busyWith) return no('Bu serverdə iş gedir.')
        if (!d.encrypted) return no('Server işləyir, bərpaya ehtiyac yoxdur.')
        d.busyWith = 'restore'; d.busyUntil = this.t + 8 * 60
        this.restoring.set(d.id, b)
        this.log(this.t, 'backup', 'restore_started', { host: d.id, msg: `backup=${b.id} by=soc.analyst` })
        return ok('Bərpa başladı, 8 dəqiqə çəkəcək.')
      }
      case 'takeTicket': case 'noteTicket': case 'closeTicket': case 'reopenTicket': {
        const k = this.tickets.find((x) => x.id === a.ticket)
        if (!k) return no('Tiket yoxdur.')
        if (a.type === 'takeTicket') { if (k.status !== 'new') return no('Tiket artıq işdədir.'); k.status = 'open'; return ok('Tiketi üzərinə götürdün.') }
        if (a.type === 'noteTicket') { k.notes.push({ t: this.t, text: a.text }); return ok('Qeyd yazıldı.') }
        if (a.type === 'reopenTicket') { if (!k.closed) return no('Tiket açıqdır.'); this.scoreTicket(k, -1); k.closed = undefined; k.status = 'open'; return ok('Tiket yenidən açıldı.') }
        if (k.closed) return no('Tiket bağlıdır.')
        k.status = 'closed'
        k.closed = { t: this.t, verdict: a.verdict, pins: a.pins, reason: a.reason }
        this.scoreTicket(k, 1)
        return ok('Tiket bağlandı.')
      }
      case 'pin': {
        if (this.pins.some((p) => p.kind === a.kind && p.key === a.key)) return no('Bu artıq dəftərdədir.')
        this.pins.push({ id: ++this.pinId, kind: a.kind, key: a.key, t: a.t, text: a.text, ev: a.ev })
        return ok('Dəftərə bərkidildi.')
      }
      case 'unpin': { const i = this.pins.findIndex((p) => p.id === a.pin); if (i < 0) return no('Qeyd yoxdur.'); this.pins.splice(i, 1); return ok('Dəftərdən çıxarıldı.') }
      case 'talk': {
        const n = this.spec.dialogs.find((d) => d.who === a.who)?.nodes.find((x) => x.id === a.node)
        if (!n || (n.when && !check(this, n.when))) return no('Bu barədə danışmaq olmur.')
        const key = `${a.who}/${a.node}`
        const again = this.talked.has(key)
        this.talked.add(key)
        if (a.person) this.talked.add(`${key}/person`)
        if (n.sets) this.flags.add(n.sets)
        if (n.meters && !again) this.change(n.meters)
        return ok()
      }
      case 'readCall': { const c = this.calls.find((x) => x.id === a.call); if (!c || c.read) return no('Zəng yoxdur.'); c.read = true; return ok() }
      case 'visit': if (this.visited.has(a.room)) return no(''); this.visited.add(a.room); return ok()
      case 'look': if (this.looked.has(a.device)) return no(''); this.looked.add(a.device); return ok()
      case 'hint': {
        const i = this.spec.hints.findIndex((h) => !check(this, h.until))
        if (i < 0) return no('Rauf bəy: "Əsas işləri görmüsən. Növbəni yoxla və təhvil ver."')
        const level = this.hints.filter((h) => h.index === i).length + 1
        if (level > 3) return no(`Rauf bəy: "${this.spec.hints[i]!.place}"`)
        const h = this.spec.hints[i]!
        const text = level === 1 ? h.ask : level === 2 ? h.tool : h.place
        this.hints.push({ index: i, level, t: this.t, text })
        return ok(`Rauf bəy: "${text}"`)
      }
      case 'handover':
        this.handedOver = true
        return ok('Növbə təhvil verildi.')
    }
  }
  private scoreTicket(k: Ticket, sign: number) {
    const right = (k.closed!.verdict === 'real') === k.real
    const d = right ? (k.closed!.pins.length ? 1.5 : 0) : k.real ? -8 : -3
    this.change({ trust: d * sign })
  }

  /** Növbə təhvil veriləndən sonra dünya öz axarı ilə davam edir: açıq qalan qapıdan istifadə olunur. */
  handover() {
    this.act({ type: 'handover' })
    if (this.spec.tutorial) { this.finish(null); return }
    while (!this.over) this.tick()
  }

  outcome(): Outcome {
    const goals = this.spec.goals.map((g) => ({ id: g.id, label: g.label, why: g.why, must: g.must, phase: g.phase, skill: g.skill, skipped: !!g.skipIf && check(this, g.skipIf), ok: check(this, g.when) }))
    const carry: Carry = {}
    for (const c of this.spec.carry) if (check(this, c.when)) carry[c.flag] = { day: this.spec.day, user: c.user, device: c.device }
    return { win: !this.loseText && goals.every((g) => g.ok || g.skipped || !g.must), loseText: this.loseText, goals, carry, meters: { ...this.meters } }
  }

  /** Yaddaşdan davam: eyni seed + eyni hərəkətlər = eyni dünya */
  static replay(input: ScenarioInput, opts: SimOptions, actions: LoggedAction[], t: number): Sim {
    const s = new Sim(input, opts)
    for (const { at, ...a } of actions) {
      while (!s.over && s.t < at) s.tick()
      if (a.type === 'handover') { s.handover(); return s }
      s.act(a as Action)
    }
    while (!s.over && s.t < t) s.tick()
    return s
  }

  date(t: number): Date {
    return new Date(Date.UTC(2031, 2, this.spec.day, 0, 0, Math.round(this.spec.startHour * 3600 + t)))
  }
  clock(t: number, withDate = false): string {
    const iso = this.date(t).toISOString()
    return withDate ? `${iso.slice(0, 10)} ${iso.slice(11, 19)}` : iso.slice(11, 19)
  }
  nameOf(id: string): string {
    return this.users[id]?.name ?? ({ rauf: 'Rauf bəy', rehber: 'Sevda xanım (direktor)', qebul: 'Həsən əmi (qəbul)' } as Record<string, string>)[id] ?? id
  }
}
