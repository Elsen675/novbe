import type { LogRow, Sim } from './engine'

/** SIEM axtarışı: açar=dəyər, -açar=dəyər, *, "dırnaq" və sərbəst söz. last=30m son müddəti göstərir. */
export interface Query { terms: { key: string | null; value: string; neg: boolean }[]; last: number | null; error: string | null }

const KEYS: Record<string, keyof LogRow> = { user: 'user', host: 'host', device: 'host', ip: 'ip', event: 'event', source: 'source', domain: 'domain', id: 'id' }

export function parseQuery(text: string): Query {
  const q: Query = { terms: [], last: null, error: null }
  for (const m of text.matchAll(/(-)?(?:([a-zA-Z]+)=)?(?:"([^"]*)"|(\S+))/g)) {
    const value = (m[3] ?? m[4] ?? '').toLowerCase()
    const key = m[2]?.toLowerCase() ?? null
    if (!value) continue
    if (key === 'last') {
      const l = /^(\d+)(m|h)$/.exec(value)
      if (l) q.last = Number(l[1]) * (l[2] === 'h' ? 3600 : 60)
      else q.error = 'last üçün nümunə: last=30m və ya last=2h'
      continue
    }
    q.terms.push({ key, value, neg: !!m[1] })
  }
  return q
}

function hit(hay: string, needle: string): boolean {
  if (!needle.includes('*')) return hay === needle
  const parts = needle.split('*').map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
  return new RegExp(`^${parts.join('.*')}$`).test(hay)
}

export function searchLogs(sim: Sim, text: string): LogRow[] {
  const q = parseQuery(text)
  const since = q.last === null ? -Infinity : sim.t - q.last
  return sim.logs.filter((r) => {
    if (r.t < since) return false
    return q.terms.every(({ key, value, neg }) => {
      let ok: boolean
      if (!key) ok = `${r.event} ${r.source} ${r.user ?? ''} ${r.host ?? ''} ${r.ip ?? ''} ${r.domain ?? ''} ${r.msg}`.toLowerCase().includes(value)
      else if (KEYS[key]) ok = hit(String(r[KEYS[key]] ?? '').toLowerCase(), value)
      else ok = r.msg.toLowerCase().includes(`${key}=${value}`) || r.msg.toLowerCase().includes(`${key}="${value}`)
      return ok !== neg
    })
  })
}

export interface Reputation { key: string; kind: string; verdict: 'clean' | 'unknown' | 'suspicious' | 'malicious'; age?: string; note: string; ev?: string }

export function lookupReputation(sim: Sim, raw: string, benign: { domain: string; ip: string; age: string; note: string }[]): Reputation | null {
  const key = raw.trim().toLowerCase()
  if (!key) return null
  const r = sim.spec.reputation.find((x) => x.key.toLowerCase() === key || (x.kind === 'hash' && key.length >= 8 && x.key.startsWith(key)))
  if (r) return r
  const kind = /^\d+(\.\d+){3}$/.test(key) ? 'ip' : key.includes('.') ? 'domain' : 'hash'
  const b = benign.find((x) => x.domain === key || x.ip === key)
  if (b) return { key, kind, verdict: 'clean', age: b.age, note: b.note }
  if (kind === 'ip' && key.startsWith('10.')) {
    const d = sim.hostOf(key)
    return { key, kind, verdict: 'clean', note: `Daxili ünvan${d ? `: ${d.id} (${d.label})` : ''}. Xarici bazalarda daxili ünvanlar olmur.` }
  }
  if (kind === 'domain' && key.endsWith('xezerlogistika.example')) return { key, kind, verdict: 'clean', age: '14 il', note: 'Bizim şirkətin domenidir.' }
  return { key, kind, verdict: 'unknown', note: 'Bu barədə məlumat yoxdur. Bu nə yaxşı, nə də pis deməkdir.' }
}

/** Dəlilin alətlərdə göründüyü yerlər: həm testlər, həm də "bax, burada idi" keçidi üçün */
export function findEvidence(sim: Sim, ev: string): { tool: string; text: string; t: number | null; logId?: number }[] {
  const out: { tool: string; text: string; t: number | null; logId?: number }[] = []
  for (const m of sim.mails) if (m.ev === ev) out.push({ tool: 'Poçt təhlükəsizliyi', t: m.t, text: `${m.fromName} <${m.from}> · ${m.subject}` })
  for (const p of sim.procs) if (p.ev === ev) out.push({ tool: 'EDR', t: p.start, text: `${p.device}: ${p.name} (${p.cmd})` })
  for (const r of sim.logs) if (r.ev === ev) out.push({ tool: 'SIEM', t: r.t, logId: r.id, text: `${r.source} ${r.event} ${[r.user, r.host, r.ip, r.domain].filter(Boolean).join(' ')} ${r.msg}` })
  for (const f of sim.flows) if (f.ev === ev) out.push({ tool: 'Firewall', t: f.start, text: `${f.label}: ${f.ips}, ${f.rps} sorğu/san` })
  for (const r of sim.spec.reputation) if (r.ev === ev) out.push({ tool: 'Reputasiya yoxlaması', t: null, text: `${r.key}: ${r.age ?? ''} ${r.note}` })
  for (const d of sim.spec.dialogs) for (const n of d.nodes) if (n.ev === ev) out.push({ tool: 'Söhbət', t: null, text: `${sim.nameOf(d.who)}: "${n.evPerson ? n.aPerson : n.a}"` })
  for (const l of sim.spec.looks) if (l.ev === ev) out.push({ tool: 'Masaya baxış', t: null, text: l.text })
  return out
}
