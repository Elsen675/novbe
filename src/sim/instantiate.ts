import { COMPANY_DOMAIN, SITE_DOMAIN } from '../config'
import { Rng, hashSeed } from './rng'
import { zScenario, type Scenario, type ScenarioInput } from './schema'
import { makeStaff, type Person } from './staff'

/** Əvvəlki növbələrdən qalan "açıq qapılar" */
export type Carry = Record<string, { day: number; user?: string; device?: string }>

export type CastValue = string | Person

/** Adi internet xidmətləri: fon trafiki üçün, hamısı uydurma və zərərsizdir. */
export const BENIGN_SITES: { domain: string; ip: string; age: string; note: string }[] = [
  { domain: 'xeber-gundem.example', ip: '198.51.100.11', age: '9 il', note: 'Xəbər saytı. Şikayət yoxdur.' },
  { domain: 'hava-melumat.example', ip: '198.51.100.12', age: '7 il', note: 'Hava proqnozu. Şikayət yoxdur.' },
  { domain: 'yol-xeritesi.example', ip: '198.51.100.13', age: '11 il', note: 'Xəritə xidməti. Şikayət yoxdur.' },
  { domain: 'bank-kabinet.example', ip: '198.51.100.14', age: '12 il', note: 'Bankın müştəri kabineti. Şirkət burada hesab saxlayır.' },
  { domain: 'ofis-bulud.example', ip: '198.51.100.15', age: '10 il', note: 'Ofis proqramları xidməti. Şirkətin rəsmi müqaviləsi var.' },
  { domain: 'gomruk-portal.example', ip: '198.51.100.16', age: '8 il', note: 'Gömrük bəyannamələri portalı. Logistika hər gün istifadə edir.' },
  { domain: 'yenileme-merkezi.example', ip: '198.51.100.17', age: '13 il', note: 'Proqram yenilənmələri. Şikayət yoxdur.' },
  { domain: 'video-ders.example', ip: '198.51.100.18', age: '6 il', note: 'Təlim videoları. Şikayət yoxdur.' },
]

export function resolveTemplate(s: string, cast: Record<string, CastValue>): string {
  return s.replace(/\{([a-zA-Z][\w]*)(?:\.(\w+))?\}/g, (whole, name: string, prop?: string) => {
    if (name === 'company' && !prop) return COMPANY_DOMAIN
    if (name === 'site' && !prop) return SITE_DOMAIN
    const v = cast[name]
    if (v === undefined) throw new Error(`Naməlum rol: ${whole}`)
    if (typeof v === 'string') {
      if (prop) throw new Error(`Rolun xassəsi yoxdur: ${whole}`)
      return v
    }
    const r = prop ? v[prop as keyof Person] : v.id
    if (r === undefined || r === null) throw new Error(`Boş xassə: ${whole}`)
    return String(r)
  })
}

function walk<T>(node: T, cast: Record<string, CastValue>): T {
  if (typeof node === 'string') return resolveTemplate(node, cast) as T
  if (Array.isArray(node)) return node.map((x) => walk(x, cast)) as T
  if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v, cast)])) as T
  return node
}

export interface Instance { spec: Scenario; cast: Record<string, CastValue>; staff: Person[] }

export function instantiate(input: ScenarioInput, seed: number, campaignSeed: number, carry: Carry): Instance {
  const raw = zScenario.parse(input)
  const rng = new Rng(hashSeed('cast', raw.id, seed))
  const staff = makeStaff(campaignSeed)
  const cast: Record<string, CastValue> = {}
  const usedUsers = new Set<string>()
  const usedIps = new Set<string>()
  const pickUser = (dept?: string[]): Person => {
    const pool = staff.filter((p) => !usedUsers.has(p.id) && (dept ? dept.includes(p.dept) : p.desk !== null))
    const p = rng.pick(pool)
    usedUsers.add(p.id)
    return p
  }
  for (const [name, c] of Object.entries(raw.cast)) {
    switch (c.pick) {
      case 'user': cast[name] = pickUser(c.dept); break
      case 'carryUser': {
        const id = c.from.map((f) => carry[f]?.user).find((u) => u && !usedUsers.has(u))
        const p = staff.find((x) => x.id === id)
        if (p) { usedUsers.add(p.id); cast[name] = p } else cast[name] = pickUser(c.dept)
        break
      }
      case 'door': cast[name] = c.order.find((f) => carry[f]) ?? c.else; break
      case 'ip': {
        let ip = ''
        do ip = rng.chance(0.5) ? `203.0.113.${rng.int(2, 250)}` : `192.0.2.${rng.int(2, 250)}`
        while (usedIps.has(ip))
        usedIps.add(ip)
        cast[name] = ip
        break
      }
      case 'from': cast[name] = rng.pick(c.list); break
      case 'num': cast[name] = String(rng.int(c.min, c.max)); break
      case 'hash': cast[name] = rng.hex(32); break
      case 'map': cast[name] = resolveTemplate(c.map[resolveTemplate(c.of, cast)] ?? c.else, cast); break
    }
  }
  return { spec: walk(raw, cast), cast, staff }
}

/** "30+{lag}" → 30+20 → 50 (dəqiqə) */
export function atMinutes(at: number | string): number {
  if (typeof at === 'number') return at
  const n = at.split('+').reduce((s, p) => s + Number(p), 0)
  if (!Number.isFinite(n)) throw new Error(`Yanlış vaxt: ${at}`)
  return n
}
