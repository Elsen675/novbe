import type { ScenarioInput } from '../sim/schema'

export const h2: ScenarioInput = {
  id: 'h2', order: 2, day: 6, title: 'Uğursuz girişlər', level: 'Aşağı–orta', startHour: 10, minutes: 90, playbook: 'girisler', attack: ['T1110.003 Password Spraying'],
  brief: 'Səhərdən uğursuz giriş siqnalları gəlir, bir yox, bir neçə yerdən. Kimsə parolunu unudub, nəsə köhnəlib, bəlkə də başqa şeydir. Hesabları kilidləmək əlinin altındadır, amma yadda saxla: kilidli hesab işləməyən adam deməkdir.',
  cast: {
    victim: { pick: 'user', dept: ['Satış', 'Logistika', 'Satınalma'] }, vac: { pick: 'user', dept: ['Logistika', 'Satış'] }, it: { pick: 'user', dept: ['İT'] },
    attIp: { pick: 'ip' }, attIp2: { pick: 'ip' },
    wave: { pick: 'num', min: 5, max: 10 }, share: { pick: 'from', list: ['Muqavileler', 'Qiymetler', 'Musteriler'] },
  },
  noise: { web: 1.5 },
  events: [
    { id: 'spray1', type: 'spray', at: -26, hostile: true, ip: '{attIp}', service: 'vpn', target: 'DC-01', count: 38, minutes: 13, skip: ['{victim}', '{vac}'], geo: 'xarici, ilk dəfə', agent: 'VPN client', truth: 'Bir ünvandan onlarla hesaba eyni parol bir-bir yoxlanıldı' },
    { id: 'att_ok', type: 'login', at: -14, jitter: 1, hostile: true, user: '{victim}', service: 'vpn', target: 'DC-01', ip: '{attIp}', stolen: true, session: 's1', geo: 'xarici, ilk dəfə', agent: 'VPN client', truth: 'Bir hesabın parolu sadə idi və açıldı' },
    { id: 'spray2', type: 'spray', at: '{wave}', hostile: true, ip: '{attIp}', service: 'vpn', target: 'DC-01', count: 36, minutes: 12, skip: ['{victim}', '{vac}'], geo: 'xarici, ilk dəfə', agent: 'VPN client', truth: 'İkinci dalğa: başqa bir məşhur parol yoxlanıldı' },
    { id: 'vac_fail', type: 'login', at: -19, repeat: { every: 0.8, count: 7, jitter: 0.2 }, user: '{vac}', device: '{vac.host}', service: 'wms', target: 'WMS-01', ok: false },
    { id: 'svc_fail', type: 'login', at: -60, repeat: { every: 6, count: 24 }, user: 'svc.backup', device: 'BKP-01', service: 'database', target: 'DB-01', ok: false, agent: 'BackupAgent' },
    { type: 'ticket', at: 0, ticket: 'T-301', prio: 'P3', real: false, title: 'Bir hesabda dalbadal uğursuz giriş', body: 'Avtomatik siqnal: {vac} hesabı bir neçə dəqiqədə 7 dəfə uğursuz giriş edib.' },
    { type: 'ticket', at: 1, ticket: 'T-302', prio: 'P3', real: true, title: 'VPN: uğursuz girişlər artıb', body: 'Avtomatik siqnal: son yarım saatda VPN-də uğursuz giriş sayı adi gündən çoxdur. Heç bir hesab limiti keçməyib.' },
    { type: 'ticket', at: 4, ticket: 'T-303', prio: 'P2', real: false, title: 'svc.backup müştəri bazasına girə bilmir', body: 'Avtomatik siqnal: svc.backup hesabı hər 6 dəqiqədən bir uğursuz giriş edir.' },
    { id: 'share', type: 'log', at: 20, jitter: 2, repeat: { every: 7, count: 3 }, hostile: true, source: 'server', event: 'file_access', user: '{victim}', host: 'FILE-01', ip: '{attIp}', msg: 'share="{share}" action=list,read count=212', via: { session: 's1' }, truth: 'Hücumçu VPN-dən fayl serverinə keçdi və qovluqları oxudu', meters: { data: -5 } },
    { id: 'att_again', type: 'login', at: 33, repeat: { every: 14, count: 3 }, hostile: true, user: '{victim}', service: 'vpn', target: 'DC-01', ip: '{attIp2}', stolen: true, session: 's2', geo: 'xarici, ilk dəfə', agent: 'VPN client', truth: 'Hücumçu başqa ünvandan eyni hesabla qayıtdı' },
    { id: 'collect', type: 'log', at: 58, hostile: true, source: 'server', event: 'archive_created', user: '{victim}', host: 'FILE-01', ip: '{attIp2}', msg: 'path="{share}\\\\arxiv.zip" size=1.9GB', when: { all: ['hostileSession:{victim}', { not: 'segCut:server' }, { not: 'offline:FILE-01' }] }, truth: 'Müqavilələr bir arxivə yığıldı', meters: { data: -20 } },
    { type: 'call', at: 60, who: 'rehber', text: 'Fayl serveri çox yavaşlayıb, satış şikayət edir. Nə baş verir?', when: 'happened:collect' },
    { id: 'gone', type: 'step', at: 74, hostile: true, when: { all: ['happened:collect', 'hostileSession:{victim}'] }, truth: 'Arxiv şirkətdən çıxarıldı' },
  ],
  reputation: [
    { key: '{attIp}', kind: 'ip', verdict: 'suspicious', note: 'Son həftədə bir neçə şirkətin VPN-ində giriş cəhdi ilə bağlı şikayət var.', ev: 'rep_ip' },
    { key: '{attIp2}', kind: 'ip', verdict: 'unknown', note: 'Məlumat yoxdur. İcarə serveri provayderinin ünvanıdır.' },
  ],
  dialogs: [
    { who: '{vac}', open: 'Salam! Bu gün işə qayıtmışam, hələ özümə gəlirəm.', nodes: [
      { id: 'pw', q: 'Anbar proqramına bir neçə dəfə girə bilməmisən. Sən idin?', a: 'Hə, mən idim. Üç həftə məzuniyyətdə idim, parol yadımdan çıxıb. Kompüterə girirəm, anbar proqramına yox.', ev: 'vac_says' },
    ] },
    { who: '{it}', open: 'İT, eşidirəm.', nodes: [
      { id: 'svc', q: 'svc.backup hesabı bazaya girə bilmir. Bu nədir?', a: 'Off, dünən bazada parolu yeniləmişəm, nüsxə proqramında köhnəsi qalıb. Bu gün düzəldərəm. Zərərli heç nə yoxdur.', ev: 'svc_says' },
      { id: 'mfa', q: 'VPN-də ikinci təsdiq niyə yoxdur?', a: 'Texniki olaraq hazırdır. Hesab idarəetməsində istənilən hesab üçün MFA tələb edə bilərsən, sadəcə heç kim qərar verməyib.' },
    ] },
    { who: '{victim}', open: 'Bəli, eşidirəm.', nodes: [
      { id: 'vpn', q: 'Bu gün VPN ilə qoşulmusan?', a: 'Yox, mən ofisdəyəm, VPN nəyimə lazımdır? Onu axırıncı dəfə qışda işlətmişəm.', ev: 'victim_vpn' },
      { id: 'pw', q: 'Parolun necədir? Dəyişəcəyik, sadəcə bilmək istəyirəm.', a: 'Parolum sadədir, fəsil və il. Yadda qalsın deyə elə qoymuşdum.', aPerson: 'Bahar və il... Bilirəm, yaxşı deyil. Amma hamı belə edir axı.' },
    ] },
  ],
  evidence: [
    { ev: 'spray1', label: 'Bir ünvandan çoxlu hesaba bir-iki cəhd', where: 'SIEM', skill: 'log' },
    { ev: 'att_ok', label: 'Həmin ünvandan bir uğurlu giriş', where: 'SIEM və Hesab idarəetməsi', skill: 'account' },
    { ev: 'rep_ip', label: 'Mənbə haqqında şikayətlər', where: 'Reputasiya yoxlaması', skill: 'network', key: false },
    { ev: 'victim_vpn', label: 'Hesabın sahibi VPN işlətmədiyini deyir', where: 'Söhbət', skill: 'decision' },
  ],
  goals: [
    { id: 'creds', label: 'Açılmış hesabın parolu artıq işləmir', why: 'Mənbəni bloklayanda hücumçu ünvanı dəyişib eyni parolla qayıdır.', when: 'credsDead:{victim}', must: true, phase: 'contain', skill: 'account' },
    { id: 'out', label: 'Hücumçu içəridən çıxarılıb', why: 'Açıq VPN sessiyası parol dəyişəndən sonra da yaşayır.', when: { not: 'hostileSession:{victim}' }, must: true, phase: 'eradicate', skill: 'account' },
    { id: 'mfa', label: 'Hesab üçün MFA tələb olunub', why: 'Bu işçi növbəti parolu da sadə seçə bilər. İkinci təsdiq olanda təxmin edilmiş parol tək başına bəs etmir.', when: 'mfa:{victim}', must: false, phase: 'recover', skill: 'account' },
    { id: 'src', label: 'Cəhdlərin mənbəyi bloklanıb', why: 'Bu, növbəti dalğanı dayandırır və səs-küyü azaldır. Tək başına çatmır, amma lazımdır.', when: 'ipBlocked:{attIp}', must: false, phase: 'contain', skill: 'network' },
    { id: 'calm', label: 'Şirkət işləməyə davam edib', why: 'Bütün hesabları kilidləmək hücumçunun edə bilmədiyini onun əvəzinə etməkdir.', when: { not: 'meterBelow:business:75' }, must: false, phase: 'contain', skill: 'decision' },
    { id: 'benign', label: 'Unudulmuş parolu və köhnə proqramı hücumdan ayırdın', why: 'Bir hesabda çox səhv insandır, bərabər aralıqla səhv proqramdır, çox hesabda az səhv isə hücumdur.', when: { all: ['closed:T-301:false', 'closed:T-303:false'] }, must: false, phase: 'analyze', skill: 'log' },
    { id: 'ticket', label: 'VPN tiketini real hadisə kimi bağladın', why: 'Siqnal zəif idi: heç bir hesab limiti keçməmişdi. Onu nümunəni görən analitik real etdi.', when: 'closed:T-302:real', must: false, phase: 'lessons', skill: 'decision' },
  ],
  lose: [{ when: 'happened:gone', text: 'Hücumçu bir işçinin hesabı ilə fayl serverindəki müqavilələri arxivə yığıb apardı.' }],
  carry: [{ flag: 'door_account', when: { not: 'mfa:{victim}' }, user: '{victim}' }],
  hints: [
    { until: { any: ['pinned:spray1', 'pinned:spray2'] }, ask: 'Üç tiketin hər birində bu sualı ver: neçə hesab, neçə mənbə, hansı ritm?', tool: 'SIEM-də uğursuz girişləri mənbəyə görə saymaq olur.', place: 'SIEM-də event=login_failed axtar, sonra "IP-yə görə say" seç. Hansı ünvan çox hesaba toxunub?' },
    { until: 'pinned:att_ok', ask: 'Yüz qapını yoxlayan adam heç birini aça bilmədi?', tool: 'Eyni mənbənin uğursuz yox, uğurlu girişlərini axtar.', place: 'SIEM-də tapdığın ünvanı ip= ilə yaz və event=login_success əlavə et.' },
    { until: 'credsDead:{victim}', ask: 'Ünvanı bloklasan, hücumçunun əlində nə qalır?', tool: 'Hesab idarəetməsində həmin hesaba bax.', place: 'Parol, sessiya və ikinci təsdiq: üçü də həmin hesabın səhifəsindədir.' },
    { until: { not: 'hostileSession:{victim}' }, ask: 'Parol dəyişib. Bəs artıq içəridə olan?', tool: 'Hesab idarəetməsində açıq sessiyaların yerinə bax.', place: 'Həmin hesabın siyahısında 10. ilə başlamayan sessiya varmı?' },
  ],
  report: {
    story: [
      { text: 'Hücumçu bir ünvandan onlarla hesaba eyni sadə parolu yoxladı. Hər hesaba bir-iki cəhd düşdüyü üçün heç bir hesab limiti keçmədi.' },
      { text: 'Bir işçinin parolu fəsil və ildən ibarət idi. O hesab açıldı və hücumçu VPN ilə içəri keçdi.' },
      { text: 'Bu hesabda ikinci təsdiq hələ də tələb olunmur. Növbəti sadə parol yenə açıla bilər.', when: { not: 'mfa:{victim}' } },
    ],
    why: 'Uğursuz girişin sayı yox, forması danışır. Çox hesab və bir mənbə görəndə növbəti sual "alınıbmı?" olmalıdır. Uğurlu girişi tapandan sonra parol, sessiya və ikinci təsdiq birlikdə bağlanır. Mənbəni bloklamaq vaxt qazandırır, amma ünvan dəyişmək hücumçu üçün bir dəqiqəlik işdir.',
    real: 'Real hücumlarda cəhdlər yüzlərlə ünvandan və günlərlə davam edə bilər, ona görə vaxt aralığını da geniş götürürlər. MFA adətən bir nəfərə yox, bütün VPN istifadəçilərinə qoyulur. Oyunda bir hesab üçün kifayət sayılır.',
    sample: 'VPN-də bir xarici ünvan onlarla hesaba bir-iki dəfə giriş yoxlamışdı, bu password spraying idi. Həmin ünvandan bir uğurlu giriş tapdım, sahibi isə VPN işlətmədiyini dedi. Parolu sıfırladım, sessiyaları bağladım və MFA tələb etdim, çünki ünvanı bloklamaq tək başına onu saxlamazdı.',
  },
}
