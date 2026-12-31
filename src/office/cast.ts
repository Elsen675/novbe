import { hashSeed } from '../sim/rng'

/** Hansı işçi hansı modeldir: ada (cins) görə, id-dən sabit seçilir, ona görə yükləmədən sonra da eyni qalır. */
const WOMEN = ['Business_Female_01', 'Business_Female_03', 'Business_Female_04', 'Female_Adult_02', 'Female_Adult_09', 'Female_Adult_14', 'Female_Adult_15']
const MEN = ['Business_Male_01', 'Business_Male_02', 'Business_Male_06', 'Business_Male_07', 'Male_Adult_02', 'Male_Adult_08', 'Male_Adult_13', 'Male_Adult_14']
const FEMALE_NAMES = new Set(['Aysel', 'Günel', 'Nigar', 'Ləman', 'Səbinə', 'Aytən', 'Fidan', 'Nərmin', 'Xəyalə', 'Türkan', 'Zəhra', 'Könül', 'Lalə', 'Pərvin', 'Ülviyyə'])
export const NPC_AVATAR: Record<string, string> = { rauf: 'Business_Male_04', rehber: 'Business_Female_02', qebul: 'Male_Adult_03' }
export const AVATARS = [...WOMEN, ...MEN, ...Object.values(NPC_AVATAR)]
export function avatarOf(id: string, first: string): string {
  const own = NPC_AVATAR[id]
  if (own) return own
  const list = FEMALE_NAMES.has(first) ? WOMEN : MEN
  return list[(hashSeed(id) >>> 4) % list.length]!
}
/** Yanaşı oturanlar eyni modeldə olmasın: sıra ilə gedir, son 5 nəfərdə işlənmiş model təkrarlanmır */
export function castAll(staff: { id: string; first: string }[]): Map<string, string> {
  const out = new Map<string, string>(), recent: string[] = []
  for (const p of staff) {
    const list = FEMALE_NAMES.has(p.first) ? WOMEN : MEN
    const start = hashSeed(p.id) >>> 4
    let pick = avatarOf(p.id, p.first)
    for (let i = 0; i < list.length; i++) { const c = list[(start + i) % list.length]!; if (!recent.includes(c)) { pick = c; break } }
    out.set(p.id, pick)
    recent.push(pick)
    if (recent.length > 7) recent.shift()
  }
  return out
}
