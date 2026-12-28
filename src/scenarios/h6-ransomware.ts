import type { Cond, ScenarioInput } from '../sim/schema'

const ext: Cond = { any: ['eq:{door}:door_session', 'eq:{door}:door_account', 'eq:{door}:vendor'] }
/** Giriş yolu hələ açıqdır */
const entryOpen: Cond = {
  any: [
    { all: [{ not: 'eq:{door}:door_device' }, { any: ['hostileSession:{acct}', { not: 'credsDead:{acct}' }] }] },
    { all: ['eq:{door}:door_device', 'infected:{eu.host}', { not: 'offline:{eu.host}' }] },
  ],
}
const adminOpen: Cond = { any: ['hostileSession:adm.server', { not: 'credsDead:adm.server' }] }
/** Operatorun hədəfə yolu varmı */
const op = (srv: string): Cond => ({ all: ['hostileSession:adm.server', `reach:{src}:${srv}`, { not: 'ipBlocked:{src}' }] })

export const h6: ScenarioInput = {
  id: 'h6', order: 6, day: 15, title: 'Ransomware', level: 'Kritik', startHour: 9.5, minutes: 130, playbook: 'ransomware', attack: ['T1021 Remote Services', 'T1490 Inhibit System Recovery', 'T1486 Data Encrypted for Impact'],
  brief: 'Bu gün səhərdən ürəyim narahatdır, serverlərdə qəribə girişlər var. Nə baş versə də, sıranı itirmə: əvvəl yayılmanı kəs, sonra ehtiyat nüsxələri qoru, sonra girişi tap, yalnız ondan sonra bərpa et. Pul qərarını tək vermə.',
  cast: {
    door: { pick: 'door', order: ['door_session', 'door_account', 'door_device', 'door_web'], else: 'vendor' },
    eu: { pick: 'carryUser', from: ['door_session', 'door_account', 'door_device'], dept: ['Satış', 'Logistika'] },
    it: { pick: 'user', dept: ['İT'] }, wh: { pick: 'user', dept: ['Logistika'] },
    attIp: { pick: 'ip' }, c2: { pick: 'ip' }, mal: { pick: 'hash' },
    acct: { pick: 'map', of: '{door}', map: { vendor: 'tex.servis', door_web: 'webadmin' }, else: '{eu}' },
    src: { pick: 'map', of: '{door}', map: { door_device: '{eu.ip}', door_web: '10.0.20.10' }, else: '{attIp}' },
    lag: { pick: 'map', of: '{door}', map: { vendor: '20' }, else: '0' },
  },
  noise: { web: 1 },
  events: [
    { id: 'entry_ext', type: 'login', at: '-52+{lag}', jitter: 3, hostile: true, user: '{acct}', service: 'vpn', target: 'DC-01', ip: '{attIp}', stolen: true, session: 'se', geo: 'xarici, ilk dəfə', agent: 'VPN client/Linux', when: ext, truth: 'Hücumçu şirkətə girdi' },
    { id: 'entry_infect', type: 'infect', at: -80, hostile: true, device: '{eu.host}', when: 'eq:{door}:door_device' },
    { id: 'entry_proc', type: 'proc', at: -79, hostile: true, device: '{eu.host}', proc: 'g1', name: 'saat-komekci.exe', cmd: 'saat-komekci.exe --quiet', path: 'C:\\ProgramData\\saat-komekci.exe', user: 'SYSTEM', hash: '{mal}', signed: false, when: 'eq:{door}:door_device', truth: 'Əvvəldən qalan gizli proqram oyandı' },
    { id: 'entry_beacon', type: 'net', at: -78, repeat: { every: 11, count: 18, jitter: 0.3 }, hostile: true, device: '{eu.host}', dst: '{c2}', port: 443, proc: 'g1', via: { proc: 'g1' }, when: 'eq:{door}:door_device' },
    { id: 'entry_dev', type: 'login', at: -52, jitter: 3, hostile: true, user: '{eu}', device: '{eu.host}', service: 'remote-desktop', target: 'FILE-01', stolen: true, session: 'se', agent: 'RemoteShell', when: 'eq:{door}:door_device', truth: 'Yoluxmuş kompüterdən fayl serverinə keçdi' },
    { id: 'entry_weblog', type: 'log', at: -56, hostile: true, source: 'web', event: 'http_request', host: 'WEB-01', ip: '{attIp}', domain: '{site}', msg: 'POST /panel/yardim-kohne 200 agent="Browser/Linux"', when: 'eq:{door}:door_web', truth: 'Veb serverdə qalan gizli fayl çağırıldı' },
    { id: 'entry_web', type: 'login', at: -52, jitter: 2, hostile: true, user: 'webadmin', device: 'WEB-01', service: 'remote-desktop', target: 'FILE-01', stolen: true, session: 'se', agent: 'RemoteShell', when: 'eq:{door}:door_web', truth: 'Veb serverdən fayl serverinə keçdi' },
    { id: 'hop', type: 'log', at: '-34+{lag}', hostile: true, source: 'server', event: 'remote_session', user: '{acct}', host: 'FILE-01', ip: '{src}', msg: 'service=remote-desktop action=credential_read target=memory', via: { session: 'se' }, truth: 'Fayl serverinin yaddaşından administrator parolunu götürdü' },
    { id: 'adm_in', type: 'login', at: '-14+{lag}', jitter: 1, hostile: true, user: 'adm.server', device: 'FILE-01', service: 'remote-desktop', target: 'DC-01', stolen: true, session: 'sa', agent: 'RemoteShell', when: 'happened:hop', truth: 'Oğurlanmış admin hesabı ilə serverdən-serverə keçməyə başladı' },
    { id: 'adm_hop', type: 'log', at: '-9+{lag}', repeat: { every: 3, count: 3 }, hostile: true, source: 'auth', event: 'login_success', user: 'adm.server', host: 'WMS-01', ip: '10.0.10.20', msg: 'service=remote-desktop result=ok geo="daxili şəbəkə" agent="RemoteShell"', via: { session: 'sa' }, when: 'happened:adm_in' },
    { id: 'adm_back', type: 'login', at: '11+{lag}', repeat: { every: 13, count: 6 }, hostile: true, user: 'adm.server', ip: '{src}', service: 'vpn', target: 'DC-01', stolen: true, session: 'sb', agent: 'RemoteShell', when: { all: ['happened:hop', entryOpen] }, truth: 'Admin hesabı ilə yenidən girdi' },
    { type: 'ticket', at: 0, ticket: 'T-701', prio: 'P3', real: false, title: 'DC-01 yenilənmədən sonra xəbərdarlıq verir', body: 'Avtomatik siqnal: hesab serverində gecə yenilənmə quraşdırılıb, bir xidmət gec başlayıb.' },
    { type: 'ticket', at: 1, ticket: 'T-702', prio: 'P2', real: true, title: 'adm.server qeyri-adi işləyir', body: 'Avtomatik siqnal: server administratoru hesabı qısa vaxtda bir neçə serverə girib. İT bu gün planlı iş bildirməyib.', when: 'happened:adm_in' },
    { type: 'ticket', at: 9, ticket: 'T-702', prio: 'P2', real: true, title: 'adm.server qeyri-adi işləyir', body: 'Avtomatik siqnal: server administratoru hesabı qısa vaxtda bir neçə serverə girib. İT bu gün planlı iş bildirməyib.', when: { all: ['happened:adm_in', 'eq:{door}:vendor'] } },
    { type: 'ticket', at: 5, ticket: 'T-703', prio: 'P4', real: false, title: 'BKP-01 diski 82% dolub', body: 'Avtomatik siqnal: ehtiyat nüsxə qurğusunda boş yer azalır.' },
    { type: 'log', at: -20, id: 'patch', source: 'server', event: 'update_installed', host: 'DC-01', user: 'svc.scan', msg: 'package=monthly-update result=ok reboot=done service_delay=140s' },
    { id: 'enc_file', type: 'encrypt', at: '3+{lag}', hostile: true, device: 'FILE-01', when: op('FILE-01'), truth: 'Fayl serveri şifrələndi', meters: { data: -8, trust: -5 } },
    { type: 'ticket', at: '4+{lag}', ticket: 'T-704', prio: 'P1', real: true, title: 'Ümumi qovluqdakı fayllar açılmır', body: '{wh.name} (Logistika): "Bütün sənədlərin sonluğu .kilid olub. Qovluqda bir mətn faylı var, pul istəyir!"', when: 'happened:enc_file' },
    { type: 'call', at: '14+{lag}', who: 'rehber', text: 'Ekranda pul tələbi var. Bəlkə ödəyək, qurtarsın? Yanıma gəlin.', when: 'happened:enc_file' },
    { id: 'wipe', type: 'wipeBackups', at: '24+{lag}', jitter: 1, hostile: true, server: '*', when: { all: ['hostileSession:adm.server', { not: 'ipBlocked:{src}' }] }, truth: 'Ehtiyat nüsxələri silməyə çalışdı', meters: { data: -10 } },
    { id: 'enc_wms', type: 'encrypt', at: '36+{lag}', jitter: 1, hostile: true, device: 'WMS-01', when: op('WMS-01'), truth: 'Anbar sistemi şifrələndi, yüklər dayandı', meters: { data: -8, trust: -8 } },
    { id: 'enc_db', type: 'encrypt', at: '50+{lag}', jitter: 1, hostile: true, device: 'DB-01', when: op('DB-01'), truth: 'Müştəri bazası şifrələndi', meters: { data: -15, trust: -10 } },
  ],
  reputation: [
    { key: '{attIp}', kind: 'ip', verdict: 'suspicious', note: 'Bir neçə şirkətin VPN və uzaqdan giriş jurnalında oğurlanmış hesablarla görünüb.' },
    { key: '{c2}', kind: 'ip', verdict: 'suspicious', note: 'Yoluxmuş kompüterlərin müntəzəm qoşulduğu server kimi bildirilib.' },
    { key: '{mal}', kind: 'hash', verdict: 'suspicious', note: 'Bir həftə əvvəl fləşka ilə yayılan proqram ailəsinə oxşayır.' },
  ],
  backups: [
    { id: 'FILE-A', server: 'FILE-01', daysAgo: 1, tainted: true, lossData: 1 }, { id: 'FILE-B', server: 'FILE-01', daysAgo: 4, tainted: false, lossData: 4 }, { id: 'FILE-C', server: 'FILE-01', daysAgo: 9, tainted: false, lossData: 10 },
    { id: 'WMS-A', server: 'WMS-01', daysAgo: 1, tainted: false, lossData: 1 }, { id: 'WMS-B', server: 'WMS-01', daysAgo: 4, tainted: false, lossData: 5 },
    { id: 'DB-A', server: 'DB-01', daysAgo: 1, tainted: false, lossData: 1 }, { id: 'DB-B', server: 'DB-01', daysAgo: 4, tainted: false, lossData: 6 },
  ],
  foothold: { any: [adminOpen, entryOpen] },
  dialogs: [
    { who: '{it}', open: 'İT! Bizdə də hər şey yanır, tez de.', nodes: [
      { id: 'adm', q: 'adm.server hesabını indi siz işlədirsiniz?', a: 'Yox! Bu gün heç kim o hesabla işləməyib. Biz ona ayda bir dəfə giririk.', ev: 'it_adm' },
      { id: 'dc', q: 'DC-01-də gecə nə olub?', a: 'Aylıq yenilənmədir, planlı idi. Xidmət hər dəfə bir az gec qalxır, narahat olma.', ev: 'it_dc' },
      { id: 'disk', q: 'BKP-01-in diski dolur?', a: 'Hə, ayın sonunda köhnələri siləcəyik. Hələ yer var.', ev: 'it_disk' },
      { id: 'vendor', q: 'tex.servis kimindir?', when: 'eq:{door}:vendor', a: 'Kassa avadanlığına baxan kənar şirkətin hesabıdır. Onlar həmişə əvvəlcədən zəng edir. Bu gün etməyiblər.', ev: 'it_vendor' },
      { id: 'panel', q: 'webadmin veb serverdən fayl serverinə niyə girsin?', when: 'eq:{door}:door_web', a: 'Heç vaxt girməməlidir. O hesab yalnız sayt panelinə aiddir.', ev: 'it_vendor' },
    ] },
    { who: '{eu}', open: 'Salam, fayllar açılmır, sizdə də?', nodes: [{ id: 'you', q: 'Bu səhər fayl serverinə uzaqdan girmisən?', a: 'Mən? Yox, mən uzaqdan girməyi bilmirəm belə.', ev: 'eu_says' }] },
    { who: '{wh}', open: 'Anbar gözləyir, maşınlar növbədədir!', nodes: [{ id: 'how', q: 'Nə vaxtdan açılmır?', a: 'Bir neçə dəqiqədir. Əvvəl bir fayl, sonra bir-bir hamısı. Göz qabağında dəyişirdi.' }] },
    { who: 'rehber', open: 'Oturun. Hamı mənə zəng edir. Mənə düzünü deyin.', nodes: [
      { id: 'state', q: 'Kimsə serverlərimizə girib faylları kilidləyir. Əvvəl yayılmanı kəsirik, sonra nüsxədən bərpa edəcəyik. Bir müddət bəzi işlər dayanacaq.', a: 'Dayansın, amma nə qədər çəkəcəyini hər yarım saatdan bir mənə deyin.', sets: 'boss_told', meters: { trust: 5 } },
      { id: 'risk', q: 'Pul ödəsək, faylların qayıdacağına zəmanət yoxdur. Yolu bağlamasaq, bir ay sonra yenə gələcəklər. Bizdə nüsxələr var.', a: 'Yəni pulu itirib fayllarsız da qala bilərik. Aydındır. Ödəmirik, siz nüsxələri qoruyun.', sets: 'no_pay', meters: { trust: 5 } },
      { id: 'pay', q: 'Məncə, ödəyək, daha tez olar.', a: 'Pulu göndərdik. Bir saat keçir, açar gəlmir, yalnız ikinci tələb gəlib...', sets: 'paid', meters: { trust: -30, data: -10 } },
    ] },
  ],
  looks: [{ device: 'FILE-01', text: 'Konsolda minlərlə ".kilid" sonluqlu fayl və "OXU_MENI.txt" görünür. Mətndə pul tələbi və geri sayan saat var.', ev: 'look_file', when: 'encrypted:FILE-01' }],
  evidence: [
    { ev: 'adm_in', label: 'Admin hesabının fayl serverindən işlədilməsi', where: 'SIEM və Hesab idarəetməsi', skill: 'account' },
    { ev: 'entry_ext', label: 'İlk giriş: yad ünvandan VPN', where: 'SIEM və Hesab idarəetməsi', skill: 'log', when: ext },
    { ev: 'entry_dev', label: 'İlk giriş: ofis kompüterindən serverə keçid', where: 'SIEM', skill: 'endpoint', when: 'eq:{door}:door_device' },
    { ev: 'entry_proc', label: 'Həmin kompüterdəki gizli proqram', where: 'EDR', skill: 'endpoint', when: 'eq:{door}:door_device' },
    { ev: 'entry_web', label: 'İlk giriş: veb serverdən fayl serverinə keçid', where: 'SIEM', skill: 'network', when: 'eq:{door}:door_web' },
    { ev: 'enc_file', label: 'Şifrələnmənin başlaması', where: 'SIEM', skill: 'log', when: 'happened:enc_file' },
  ],
  goals: [
    { id: 'admin', label: 'Oğurlanmış admin hesabı bağlanıb', why: 'Bütün serverlərin açarı bu hesabda idi. O işlədikcə hər tədbir müvəqqətidir.', when: { not: adminOpen }, must: true, phase: 'contain', skill: 'account' },
    { id: 'up', label: 'Serverlər işləyir və faylları açılır', why: 'Hadisə hücumçu gedəndə yox, iş bərpa olunanda bitir.', when: { all: [...['FILE-01', 'WMS-01', 'DB-01'].flatMap((s): Cond[] => [{ not: `encrypted:${s}` }, { not: `offline:${s}` }]), { not: 'segCut:server' }] }, must: true, phase: 'recover', skill: 'decision' },
    { id: 'entry', label: 'Giriş nöqtəsi tapılıb və bağlanıb', why: 'Suyu silməzdən əvvəl kranı bağlayırlar. Açıq giriş bərpa olunan serveri yenidən itirmək deməkdir.', when: { not: entryOpen }, must: false, phase: 'eradicate', skill: 'log' },
    { id: 'backup', label: 'Ehtiyat nüsxələr sağ qalıb', why: 'Hücumçu əvvəl nüsxələri silir ki, pul ödəməkdən başqa yol qalmasın.', when: { all: ['backupsLeft:FILE-01', 'backupsLeft:DB-01'] }, must: false, phase: 'contain', skill: 'decision' },
    { id: 'spread', label: 'Müştəri bazasına çatmayıb', why: 'Seqmenti vaxtında ayırmaq bir neçə saatlıq dayanma, ayırmamaq isə bütün bazanın itməsidir.', when: { not: 'happened:enc_db' }, must: false, phase: 'contain', skill: 'network' },
    { id: 'clean', label: 'Bərpa ikinci dəfə pozulmayıb', why: 'Ən təzə nüsxə ən yaxşı nüsxə demək deyil: hücumçu o vaxt artıq içəridə ola bilərdi.', when: { not: 'happened:reencrypt' }, skipIf: { not: 'flag:restored' }, must: false, phase: 'recover', skill: 'endpoint' },
    { id: 'boss', label: 'Direktora riskləri izah etdin, pul ödənmədi', why: 'Ödəmək faylları qaytarmağa zəmanət vermir və növbəti hücuma pul verir.', when: { all: ['flag:no_pay', { not: 'flag:paid' }] }, must: false, phase: 'lessons', skill: 'decision' },
  ],
  lose: [{ when: { all: ['encrypted:FILE-01', 'encrypted:WMS-01', 'encrypted:DB-01', 'happened:wipe'] }, text: 'Bütün əsas serverlər kilidləndi və nüsxələr silindi. Şirkətin bərpa etməyə heç nəyi qalmadı.' }],
  hints: [
    { until: { any: [{ not: 'hostileSession:adm.server' }, 'segCut:server', 'pinned:adm_in'] }, ask: 'Bu serverlərin hamısına hansı bir hesab toxunub?', tool: 'SIEM-də son bir saatın server girişlərini hesaba görə say.', place: 'adm.server hesabının girişlərinə bax: haradan işlədilir? Yayılmanı firewall-da seqmentlə kəsmək olar.' },
    { until: { any: ['segCut:backup', 'offline:BKP-01'] }, ask: 'Hücumçu sənin bərpa etməyini istəmir. Nəyi hədəfə alacaq?', tool: 'Ehtiyat nüsxələr alətinə bax: qurğu şəbəkəyə qoşuludurmu?', place: 'BKP-01-i şəbəkədən ayır: alətdən, firewall-dan və ya server otağında kabeli çıxararaq.' },
    { until: { not: adminOpen }, ask: 'Admin hesabı hələ hücumçunun əlindədir?', tool: 'Hesab idarəetməsində xidmət hesabları da var.', place: 'adm.server: parol və açıq sessiyalar.' },
    { until: { not: entryOpen }, ask: 'Admin hesabını götürməmişdən əvvəl hücumçu haradan girib?', tool: 'SIEM-də FILE-01-ə və DC-01-ə olan ilk qəribə girişi axtar.', place: 'FILE-01-də "credential_read" yazılan sətir hansı hesaba aiddir və hansı IP-dən gəlir? O IP sənə tanışdırmı?' },
    { until: { not: 'encrypted:FILE-01' }, ask: 'Ən təzə nüsxə çıxarılanda hücumçu harada idi?', tool: 'Ehtiyat nüsxələrdə bütövlük yoxlaması var.', place: 'Fayl serverinin nüsxələrini yoxla və təmiz olanların ən təzəsini seç.' },
  ],
  report: {
    story: [
      { text: 'Bu qapı 12 gün əvvəl açıq qalmışdı: saxta məktub hadisəsində bir sessiya bağlanmamışdı. Hücumçu həmin hesabla qayıtdı.', when: 'eq:{door}:door_session' },
      { text: 'Bu qapı 9 gün əvvəl açıq qalmışdı: sadə parolu tapılan hesab üçün ikinci təsdiq (MFA) tələb olunmamışdı. Yeni parol da təxmin edildi.', when: 'eq:{door}:door_account' },
      { text: 'Bu qapı 7 gün əvvəl açıq qalmışdı: fləşka hadisəsində ikinci kompüterdəki gizli proqram tapılmamışdı.', when: 'eq:{door}:door_device' },
      { text: 'Bu qapı 4 gün əvvəl açıq qalmışdı: sayt boğulanda idarə panelinə səssiz giriş fərq edilməmişdi.', when: 'eq:{door}:door_web' },
      { text: 'Əvvəlki növbələrdə bütün qapıları bağlamışdın. Hücumçu yeni yol tapmalı oldu: kənar təchizatçının hesabını oğurladı. Bu ona vaxt itirdi, sənə isə vaxt qazandırdı.', when: 'eq:{door}:vendor' },
      { text: 'Sonra fayl serverinin yaddaşından administrator parolunu götürdü, serverdən-serverə keçdi və nüsxələri silib hər şeyi kilidləmək istədi.' },
      { text: 'Bərpa olunan server yenidən kilidləndi: ya giriş hələ açıq idi, ya da nüsxənin içində gizli proqram var idi.', when: 'happened:reencrypt' },
    ],
    why: 'Sıra vacibdir. Əvvəl yayılmanı kəsirlər ki, itki artmasın. Eyni anda nüsxələri ayırırlar, çünki bərpanın yeganə ümidi odur. Sonra oğurlanmış hesabı və giriş nöqtəsini bağlayırlar. Bərpa yalnız bundan sonra başlayır, yoxsa eyni adam eyni qapıdan qayıdır.',
    real: 'Real ransomware hadisəsi saatlarla yox, günlər və həftələrlə davam edir. Polis, hüquqşünas, bəzən kənar mütəxəssislər qoşulur. Bütün parollar dəyişdirilir, serverlər bir-bir yoxlanır. Oyunda bərpa 8 dəqiqədir və nüsxə qurğusu ayrılanda da işləyir.',
    sample: 'Hücumçu köhnə açıq qalmış girişdən istifadə edib fayl serverinə keçmiş, oradan admin parolunu götürmüşdü. Əvvəl server seqmentini və nüsxə qurğusunu ayırdım ki, yayılma və silinmə dayansın. Sonra admin hesabını və ilk giriş yolunu bağladım. Yalnız ondan sonra yoxlanmış təmiz nüsxədən bərpa etdim, çünki qapı açıq qalsa, hər şey təkrarlanardı.',
  },
}
