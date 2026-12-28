import type { ToolId } from '../store/game'

export const TOOLS: { id: ToolId; name: string; icon: string; info: string }[] = [
  { id: 'tickets', name: 'Tiket növbəsi', icon: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5', info: 'Gələn siqnalların siyahısı. Real işdə buna "ticketing system" və ya "case management" deyilir.' },
  { id: 'siem', name: 'SIEM', icon: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21', info: 'Bütün sistemlərin loglarında axtarış. Real işdə SIEM proqramları eyni məntiqlə işləyir, sadəcə sorğu dili daha zəngindir.' },
  { id: 'edr', name: 'EDR', icon: 'M3 5h18v11H3zM8 20h8M12 16v4', info: 'Kompüterlərdə nə işlədiyini göstərir və uzaqdan müdaxilə edir. Real adı: Endpoint Detection and Response.' },
  { id: 'mail', name: 'Poçt təhlükəsizliyi', icon: 'M3 6h18v12H3zM3 7l9 7 9-7', info: 'Məktubların başlıqlarını, keçidlərini və alanlarını göstərir. Real adı: Email Security Gateway.' },
  { id: 'accounts', name: 'Hesab idarəetməsi', icon: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5', info: 'Hesablar, girişlər, sessiyalar və MFA. Real adı: Identity Provider və ya Directory Service.' },
  { id: 'firewall', name: 'Firewall', icon: 'M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 9.7v4.6M9 14.3V19', info: 'Şəbəkənin qapıçısı: qaydalar, trafik və seqmentlər. Real adı da firewall-dır.' },
  { id: 'map', name: 'Şəbəkə xəritəsi', icon: 'M12 3v5M12 8 5 15M12 8l7 7M3 15h5v5H3zM16 15h5v5h-5zM9.5 3h5v4h-5z', info: 'Hansı cihaz haradadır, kimindir, kiminlə danışır. Real adı: Network Map və ya Asset Inventory.' },
  { id: 'rep', name: 'Reputasiya yoxlaması', icon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2.2 2.2L15.5 10', info: 'Domen, IP və ya fayl heşi haqqında başqalarının bildiyi. Real adı: Threat Intelligence. "Məlum deyil" cavabı da olur.' },
  { id: 'backup', name: 'Ehtiyat nüsxələr', icon: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3', info: 'Serverlərin saxlanan surətləri: yoxlama və bərpa. Real adı: Backup and Recovery.' },
  { id: 'phone', name: 'Telefon', icon: 'M6 3h4l1.5 5L9 10c1 2.3 2.7 4 5 5l2-2.5 5 1.5v4c0 1.7-1.3 3-3 3C10.500 21 3 13.500 3 6c0-1.700 1.300-3 3-3z', info: 'İşçilərlə danışmaq. İnsanlar səhv xatırlaya və ya utana bilər: dediklərini loglarla tutuşdur.' },
  { id: 'notebook', name: 'Dəftər', icon: 'M6 3h13v18H6zM6 3v18M3.500 7h4M3.500 12h4M3.500 17h4M10 8h6M10 12h6', info: 'Bərkitdiyin dəlillər və onlardan qurulan vaxt xətti. Real işdə buna "incident timeline" deyilir.' },
]

export const PHASE_NAMES: Record<string, string> = { detect: 'Aşkarlama', analyze: 'Təhlil', contain: 'Təcrid', eradicate: 'Təmizləmə', recover: 'Bərpa', lessons: 'Dərs çıxarma' }
export const SKILL_NAMES: Record<string, string> = { log: 'Log oxuma', mail: 'Poçt təhlili', account: 'Hesab təhlükəsizliyi', network: 'Şəbəkə', endpoint: 'Kompüter təhlili', decision: 'Qərar vermə' }
export const METER_NAMES = { business: 'Şirkətin işi', data: 'Məlumat', trust: 'Etibar' } as const

const PLAIN = [
  ['Yox, bu gün hər şey adi qaydadadır. Kompüterim də yaxşı işləyir.', 'İşimi görürəm, qəribə heç nə görməmişəm.'],
  ['Açığı, fikir verməmişəm. Bir şey görsəm, zəng edərəm.', 'Yox, heç nə. Nəsə olub?'],
]
export function plainAnswer(n: number): string {
  const g = PLAIN[n % 2]!
  return g[(n >> 2) % 2]!
}
