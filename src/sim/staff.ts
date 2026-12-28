import { COMPANY_DOMAIN } from '../config'
import { Rng, hashSeed } from './rng'

export interface Person {
  id: string
  name: string
  first: string
  dept: string
  title: string
  email: string
  host: string | null
  ip: string | null
  /** Açıq ofisdə masa nömrəsi; yoxdursa null */
  desk: number | null
}

const FIRST = ['Aysel', 'Rəşad', 'Günel', 'Elvin', 'Nigar', 'Tural', 'Ləman', 'Orxan', 'Səbinə', 'Kamran', 'Aytən', 'Vüsal', 'Fidan', 'Ceyhun', 'Nərmin', 'Emin', 'Xəyalə', 'Samir', 'Türkan', 'Fuad', 'Zəhra', 'İlqar', 'Könül', 'Anar', 'Lalə', 'Murad', 'Pərvin', 'Tofiq', 'Ülviyyə', 'Zaur']
const LAST = ['Qarayelli', 'Sutəmiz', 'Dağyurdlu', 'Çinarlı', 'Bağbanzadə', 'Gölsevər', 'Yelçəkən', 'Narlıdağ', 'Daşkənarlı', 'Üzümçü', 'Gündoğan', 'Şamçıraq', 'Əncirli', 'Körpüçü', 'Zoğallı', 'Qayaaltı', 'Sərinbulaq', 'Yovşanlı', 'Dənizkənar', 'Palıdlı']

const DEPTS: { dept: string; count: number; desk: boolean; titles: string[] }[] = [
  { dept: 'Mühasibatlıq', count: 6, desk: true, titles: ['Mühasib', 'Baş mühasib', 'Ödəniş mütəxəssisi'] },
  { dept: 'Satış', count: 8, desk: true, titles: ['Satış meneceri', 'Müştəri meneceri'] },
  { dept: 'Marketinq', count: 4, desk: true, titles: ['Marketinq mütəxəssisi', 'Məzmun redaktoru'] },
  { dept: 'İT', count: 4, desk: true, titles: ['Sistem administratoru', 'İT dəstək mütəxəssisi'] },
  { dept: 'Kadrlar', count: 3, desk: true, titles: ['Kadrlar mütəxəssisi'] },
  { dept: 'Logistika', count: 8, desk: true, titles: ['Marşrut planlaşdırıcısı', 'Dispetçer'] },
  { dept: 'Satınalma', count: 3, desk: true, titles: ['Satınalma mütəxəssisi'] },
  { dept: 'Anbar', count: 10, desk: false, titles: ['Anbardar', 'Anbar operatoru'] },
  { dept: 'Sürücülər', count: 11, desk: false, titles: ['Sürücü'] },
]

const LATIN: Record<string, string> = { ə: 'e', ı: 'i', ğ: 'g', ş: 's', ç: 'c', ö: 'o', ü: 'u' }
export function ascii(s: string): string {
  return s.replaceAll('İ', 'i').replaceAll('I', 'i').toLowerCase().replace(/[əığşçöü]/g, (c) => LATIN[c] ?? c)
}

export const NPC = {
  rauf: { id: 'rauf', name: 'Rauf bəy', role: 'Baş analitik' },
  rehber: { id: 'rehber', name: 'Sevda xanım', role: 'İcraçı direktor' },
  qebul: { id: 'qebul', name: 'Həsən əmi', role: 'Qəbul və mühafizə' },
} as const

/** 57 işçi + direktor, Rauf bəy, qəbul = 60. Oyunçu 61-ci, yeni gələndir. */
export function makeStaff(campaignSeed: number): Person[] {
  const rng = new Rng(hashSeed('staff', campaignSeed))
  const combos: [string, string][] = []
  for (const f of FIRST) for (const l of LAST) combos.push([f, l])
  const names = rng.shuffle(combos)
  const used = new Set<string>()
  const staff: Person[] = []
  let desk = 0
  let ni = 0
  for (const d of DEPTS) {
    for (let i = 0; i < d.count; i++) {
      let first = '', last = '', id = ''
      do {
        ;[first, last] = names[ni++]!
        id = `${ascii(first)}.${ascii(last).slice(0, 1)}`
      } while (used.has(id))
      used.add(id)
      const n = d.desk ? desk++ : null
      staff.push({
        id, first, name: `${first} ${last}`, dept: d.dept, title: d.titles[i % d.titles.length]!,
        email: `${id}@${COMPANY_DOMAIN}`,
        host: n === null ? null : `WS-${String(n + 1).padStart(3, '0')}`,
        ip: n === null ? null : `10.0.50.${n + 11}`,
        desk: n,
      })
    }
  }
  return staff
}

export interface DeviceDef { id: string; ip: string; kind: 'pc' | 'server' | 'net'; seg: Segment; label: string; cost: number }
export const SEGMENTS = ['ofis', 'server', 'dmz', 'backup'] as const
export type Segment = (typeof SEGMENTS)[number]

/** cost: dayananda şirkətin işinə dəqiqəlik zərər */
export const SERVERS: DeviceDef[] = [
  { id: 'FW-01', ip: '10.0.0.1', kind: 'net', seg: 'server', label: 'Firewall', cost: 2.5 },
  { id: 'SW-01', ip: '10.0.0.2', kind: 'net', seg: 'server', label: 'Əsas switch', cost: 2.5 },
  { id: 'DC-01', ip: '10.0.10.5', kind: 'server', seg: 'server', label: 'Hesab serveri', cost: 0.6 },
  { id: 'MAIL-01', ip: '10.0.10.10', kind: 'server', seg: 'server', label: 'Poçt serveri', cost: 0.3 },
  { id: 'FILE-01', ip: '10.0.10.20', kind: 'server', seg: 'server', label: 'Fayl serveri', cost: 0.25 },
  { id: 'DB-01', ip: '10.0.10.30', kind: 'server', seg: 'server', label: 'Müştəri bazası', cost: 0.35 },
  { id: 'WMS-01', ip: '10.0.10.40', kind: 'server', seg: 'server', label: 'Anbar sistemi', cost: 0.5 },
  { id: 'WEB-01', ip: '10.0.20.10', kind: 'server', seg: 'dmz', label: 'Sifariş saytı', cost: 0.7 },
  { id: 'BKP-01', ip: '10.0.30.10', kind: 'server', seg: 'backup', label: 'Ehtiyat nüsxə qurğusu', cost: 0 },
]
