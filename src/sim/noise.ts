import { COMPANY_DOMAIN } from '../config'
import { BENIGN_SITES, type Instance } from './instantiate'
import { Rng } from './rng'
import { zEvent, type EventSpec } from './schema'

const AGENT = 'Desktop/Browser'
const PATHS = ['/', '/index', '/search', '/news', '/api/status', '/login', '/docs', '/map']
const SUBJECTS = ['Həftəlik plan', 'Görüş: saat 15:00', 'Yük siyahısı', 'Re: müqavilə layihəsi', 'Nahar siyahısı', 'Məzuniyyət cədvəli', 'Re: Re: marşrut dəyişikliyi', 'Aylıq hesabat']

/** Adi iş günü: qapı kartları, girişlər, veb və poçt. Eyni hadisə xəttindən keçir, ona görə alətlər uyğun qalır. */
export function makeNoise(inst: Instance, rng: Rng): EventSpec[] {
  const { spec, staff } = inst
  const out: EventSpec[] = []
  const push = (e: unknown) => out.push(zEvent.parse(e))
  const startMin = spec.startHour * 60
  const desk = staff.filter((p) => p.desk !== null)
  const morning = 8 * 60 + 25 - startMin // 08:25
  for (const p of desk) {
    const arrive = morning + rng.next() * 35
    push({ type: 'card', at: arrive, user: p.id, door: 'Giriş' })
    if (rng.chance(0.1)) push({ type: 'login', at: arrive + 3, user: p.id, device: p.host, service: 'windows', ok: false })
    push({ type: 'login', at: arrive + 3.5 + rng.next(), user: p.id, device: p.host, service: 'windows', target: 'DC-01', session: `w-${p.id}`, agent: 'Windows' })
    push({ type: 'login', at: arrive + 5 + rng.next(), user: p.id, device: p.host, service: 'mail', target: 'MAIL-01', session: `m-${p.id}`, agent: 'Mail client' })
  }
  const from = Math.max(morning + 40, -90)
  const span = spec.minutes - from
  const n = Math.round(spec.noise.web * span)
  for (let i = 0; i < n; i++) {
    const p = rng.pick(desk)
    const s = rng.pick(BENIGN_SITES)
    push({ type: 'web', at: from + rng.next() * span, user: p.id, domain: s.domain, ip: s.ip, path: rng.pick(PATHS), mb: Math.round(rng.next() * 40) / 10, via: { user: p.id } })
  }
  for (let i = 0; i < span / 9; i++) {
    const a = rng.pick(desk), b = rng.pick(desk)
    if (a.id === b.id) continue
    push({
      type: 'mail', at: from + rng.next() * span, mail: `n${i}`, from: a.email, fromName: a.name, ip: '10.0.10.10', to: [b.id], subject: rng.pick(SUBJECTS),
      body: `Salam, ${b.first}.\n\nMövzu üzrə qısa məlumat göndərirəm, vaxtın olanda bax.\n\n${a.first}`, spf: 'pass', dkim: 'pass', dmarc: 'pass', via: { user: a.id },
    })
  }
  for (let i = 0; i < 6; i++) {
    const p = rng.pick(staff.filter((x) => x.dept === 'İT'))
    push({ type: 'card', at: from + rng.next() * span, user: p.id, door: 'Server otağı' })
  }
  // Gecə ehtiyat nüsxəsi
  for (const srv of ['FILE-01', 'DB-01', 'WMS-01'])
    push({ type: 'log', at: -startMin + 120 + rng.int(0, 25), source: 'backup', event: 'backup_completed', user: 'svc.backup', host: srv, msg: `job=nightly target=${srv} status=ok store=BKP-01` })
  // Şirkət saytına adi ziyarətlər
  for (let i = 0; i < 10; i++)
    push({ type: 'log', at: from + rng.next() * span, source: 'web', event: 'http_request', host: 'WEB-01', ip: `198.51.100.${rng.int(101, 250)}`, domain: `sifaris.${COMPANY_DOMAIN}`, msg: `GET /sifaris/yeni 200 agent="${AGENT}"` })
  return out
}
