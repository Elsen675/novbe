import type { ScenarioInput } from '../sim/schema'

const accuse = 'Bunu {u.name} edib. Onu dərhal işdən çıxarmaq lazımdır.'
export const h5: ScenarioInput = {
  id: 'h5', order: 5, day: 13, title: 'İçəridən sızma', level: 'Yüksək', startHour: 8.75, minutes: 100, playbook: 'sizma', attack: ['T1567 Exfiltration Over Web Service'],
  brief: 'Gecə müştəri bazasından böyük köçürmə olub. Hesab bizim işçinindir. Bu, ağır məsələdir: ya kimsə oğurlayıb, ya da kimsənin hesabını oğurlayıblar. Bilmədiyini bilmirəm de. Heç kimin adını sübutsuz çəkmə.',
  cast: {
    variant: { pick: 'from', list: ['self', 'stolen'] },
    u: { pick: 'user', dept: ['Satış'] }, hr: { pick: 'user', dept: ['Kadrlar'] }, mk: { pick: 'user', dept: ['Marketinq'] }, it: { pick: 'user', dept: ['İT'] },
    attIp: { pick: 'ip' }, cloudIp: { pick: 'ip' }, cloudIp2: { pick: 'ip' },
    src: { pick: 'map', of: '{variant}', map: { self: '{u.ip}' }, else: '{attIp}' },
    rows: { pick: 'from', list: ['48 210', '51 730', '46 905'] }, m1: { pick: 'num', min: -455, max: -435 },
    cloud: { pick: 'from', list: ['sexsi-bulud.example', 'fayl-qutusu.example', 'yaddas-evi.example'] }, cloud2: { pick: 'from', list: ['tez-paylas.example', 'gonder-get.example'] },
  },
  noise: { web: 1.3 },
  events: [
    { id: 'card_out', type: 'card', at: -878, jitter: 15, user: '{u}', door: 'Çıxış' },
    // Variant: işçinin özü
    { id: 'card_in', type: 'card', at: '{m1}', user: '{u}', door: 'Giriş', when: 'eq:{variant}:self', truth: 'İşçi gecə ofisə qayıtdı' },
    { id: 'night_self', type: 'login', at: '{m1}+6', user: '{u}', device: '{u.host}', service: 'database', target: 'DB-01', session: 's1', hostile: true, when: 'eq:{variant}:self', truth: 'Öz kompüterindən müştəri bazasına girdi' },
    { id: 'card_out2', type: 'card', at: '{m1}+62', user: '{u}', door: 'Çıxış', when: 'eq:{variant}:self' },
    // Variant: oğurlanmış hesab
    { id: 'night_vpn', type: 'login', at: '{m1}+6', user: '{u}', ip: '{attIp}', service: 'vpn', target: 'DC-01', session: 's1', stolen: true, hostile: true, geo: 'xarici, ilk dəfə', agent: 'VPN client/Linux', when: 'eq:{variant}:stolen', truth: 'Hücumçu oğurlanmış parolla VPN-ə girdi, işçi isə evdə yatırdı' },
    { id: 'export', type: 'log', at: '{m1}+14', hostile: true, source: 'server', event: 'db_export', user: '{u}', host: 'DB-01', ip: '{src}', msg: 'table=musteriler rows="{rows}" format=csv', truth: 'Müştəri bazası fayla çıxarıldı' },
    { id: 'up1', type: 'web', at: '{m1}+22', repeat: { every: 9, count: 4 }, hostile: true, user: '{u}', fromIp: '{src}', domain: '{cloud}', ip: '{cloudIp}', path: '/upload', method: 'POST', mb: 160, truth: 'Fayl şəxsi bulud yaddaşına hissə-hissə yükləndi' },
    // Zərərsiz gecə işləri
    { id: 'bk', type: 'net', at: -390, device: 'DB-01', dst: '10.0.30.10', port: 873, mb: 2900, what: 'nightly backup job' },
    { id: 'mkup', type: 'web', at: -35, jitter: 5, user: '{mk}', domain: 'ofis-bulud.example', ip: '198.51.100.15', path: '/marketinq/video', method: 'POST', mb: 740 },
    { type: 'ticket', at: 0, ticket: 'T-601', prio: 'P2', real: true, title: 'Gecə böyük yükləmə', body: 'Avtomatik siqnal: gecə {u} hesabı ilə şirkətdən kənara 600 MB-dan çox məlumat göndərilib.' },
    { type: 'ticket', at: 1, ticket: 'T-602', prio: 'P2', real: false, title: 'DB-01 gecə 2,9 GB göndərib', body: 'Avtomatik siqnal: müştəri bazası serverindən iş vaxtından kənar çox böyük köçürmə.' },
    { type: 'ticket', at: 5, ticket: 'T-603', prio: 'P3', real: false, title: 'Bulud xidmətinə 740 MB yükləmə', body: 'Avtomatik siqnal: {mk} hesabı səhər bulud xidmətinə böyük fayl yükləyib.' },
    // Növbə vaxtı davamı
    { id: 'in_self', type: 'login', at: 28, repeat: { every: 15, count: 3 }, user: '{u}', device: '{u.host}', service: 'database', target: 'DB-01', session: 's2', hostile: true, when: 'eq:{variant}:self', truth: 'İşçi bazaya yenidən girdi' },
    { id: 'in_vpn', type: 'login', at: 28, repeat: { every: 15, count: 3 }, user: '{u}', ip: '{attIp}', service: 'vpn', target: 'DC-01', session: 's2', stolen: true, hostile: true, geo: 'xarici, ilk dəfə', agent: 'VPN client/Linux', when: 'eq:{variant}:stolen', truth: 'Hücumçu VPN-ə yenidən girdi' },
    { id: 'up2', type: 'web', at: 40, repeat: { every: 12, count: 2 }, hostile: true, user: '{u}', fromIp: '{src}', domain: '{cloud}', ip: '{cloudIp}', path: '/upload', method: 'POST', mb: 210, when: 'hostileSession:{u}', truth: 'Müqavilə qiymətləri də köçürülməyə başladı', meters: { data: -14 } },
    { id: 'up3', type: 'web', at: 63, hostile: true, user: '{u}', fromIp: '{src}', domain: '{cloud2}', ip: '{cloudIp2}', path: '/new', method: 'POST', mb: 330, when: { all: ['hostileSession:{u}', { not: 'happened:up2' }] }, truth: 'Bir yol bağlandı, köçürmə başqa xidmətlə davam etdi', meters: { data: -20 } },
    { type: 'call', at: 45, who: '{hr}', text: 'Eşitdim ki, {u.first} barədə nəsə araşdırırsınız. Bizə də deyin, bu, kadr məsələsidir.' },
    { id: 'final', type: 'step', at: 84, hostile: true, when: { all: ['hostileSession:{u}', { any: ['happened:up2', 'happened:up3'] }] }, truth: 'Bütün müştəri bazası rəqibə təklif olundu', meters: { data: -30 } },
  ],
  reputation: [
    { key: '{cloud}', kind: 'domain', verdict: 'clean', age: '7 il', note: 'Şəxsi fayl saxlama xidməti. Zərərli deyil, amma şirkətin onunla müqaviləsi yoxdur.', ev: 'rep_cloud' },
    { key: '{cloud2}', kind: 'domain', verdict: 'clean', age: '4 il', note: 'Fayl paylaşma xidməti. Şirkətin müqaviləsi yoxdur.' },
    { key: '{attIp}', kind: 'ip', verdict: 'unknown', note: 'Xarici icarə serveri. Məlumat yoxdur.' },
    { key: '{cloudIp}', kind: 'ip', verdict: 'clean', note: 'Fayl saxlama xidmətinin serveri.' },
  ],
  dialogs: [
    { who: '{u}', open: 'Salam. Eşidirəm.', nodes: [
      { id: 'night_s', q: 'Dünən axşam işdən nə vaxt çıxmısan? Sadəcə vaxtları dəqiqləşdirirəm.', when: 'eq:{variant}:self', a: 'Altı radələrində, həmişəki kimi. Sonra evdə idim.', aPerson: 'Altıda çıxmışam... Sonra evdə olmuşam. Niyə soruşursunuz?', ev: 'u_says' },
      { id: 'night_v', q: 'Dünən axşam işdən nə vaxt çıxmısan? Sadəcə vaxtları dəqiqləşdirirəm.', when: 'eq:{variant}:stolen', a: 'Altıdan sonra. Evə getdim, uşaqla dərs elədik, on birdə yatdım.', ev: 'u_says' },
      { id: 'pw', q: 'Parolunu harasa yazmısan və ya kiməsə demisən?', when: 'eq:{variant}:stolen', a: 'Demərəm. Amma keçən həftə bir səhifə "sessiyan bitib" dedi, yenidən yazdım. Bir az qəribə idi.', aPerson: 'Keçən həftə bir səhifə "sessiyan bitib" dedi, yenidən yazdım. Bu, pis bir şeydir?', ev: 'u_phished' },
      { id: 'card', q: 'Qapı loglarında gecə saat ikiyə yaxın kartın oxunub.', when: { all: ['eq:{variant}:self', 'pinned:card_in'] }, a: 'Bunu telefonda danışmaq istəmirəm.', aPerson: 'Gəlmişdim... Yeni iş tapmışam. Müştəriləri mən yığmışam, siyahını özümə götürmək istədim. Düz olmadığını bilirdim.', ev: 'u_admits', evPerson: true },
    ] },
    { who: '{hr}', open: 'Kadrlar, eşidirəm. Bu söhbət aramızda qalır.', nodes: [
      { id: 'about', q: '{u.name} barədə bilməli olduğum nəsə var?', a: 'İki həftə əvvəl ərizə yazıb, ayın sonunda çıxır. Amma bu, heç nəyi sübut etmir: ildə on nəfər çıxır.', ev: 'hr_says' },
      { id: 'plan', q: 'Hesaba girişi müvəqqəti dayandırıram. Söhbəti siz, düzgün qaydada aparın.', a: 'Doğru yoldur. Mən hüquqşünasla əlaqə saxlayıram, siz dəlilləri qoruyun.', sets: 'hr_told', meters: { trust: 3 } },
    ] },
    { who: '{mk}', open: 'Marketinq, salam.', nodes: [{ id: 'video', q: 'Səhər buluda böyük fayl yükləmisən?', a: 'Hə, yeni reklam videosu. Ofis buluduna, bizim rəsmi qovluğa. Agentlik oradan götürür.', ev: 'mk_says' }] },
    { who: '{it}', open: 'İT.', nodes: [{ id: 'bk', q: 'Baza serveri gecə niyə 2,9 GB göndərib?', a: 'Gecə nüsxəsidir, hər gecə BKP-01-ə gedir. Ünvana bax, daxilidir.', ev: 'it_says' }] },
    { who: 'qebul', open: 'Salam, ay bala. Qapı mənlikdir.', nodes: [
      { id: 'n1', q: 'Gecə binaya gələn olub?', when: 'eq:{variant}:self', a: 'Gecə növbətçisi yazıb ki, satışdan biri gəlib, "sənəd unutmuşam" deyib. Adını yazmayıb. Kartda görünər.', ev: 'guard_says' },
      { id: 'n2', q: 'Gecə binaya gələn olub?', when: 'eq:{variant}:stolen', a: 'Yox, jurnal bomboşdur. Gecə bir pişik keçib, o da kartsız.', ev: 'guard_says' },
    ] },
    { who: 'rehber', open: 'Müştəri bazası barədə eşitdim. Dəqiq nə bilirik?', nodes: [
      { id: 'fact', q: 'Bilirik ki, bir işçinin hesabı ilə baza çıxarılıb. Hesabı kimin işlətdiyini hələ yoxlayırıq. Girişi dayandırıram, dəlilləri saxlayıram.', a: 'Düzgün. Adı çəkməyin, kadrlar və hüquqşünas da işə qoşulsun. Müştərilərə nə deyəcəyimizi hazırlayıram.', sets: 'boss_told', meters: { trust: 4 } },
      { id: 'acc_s', q: accuse, when: 'eq:{variant}:self', a: 'Bunu mənə sübut kimi verə bilərsiniz? Hüquqşünas deyir ki, bu cür deyilən söz məhkəmədə bizə qarşı işləyər.', sets: 'accused', meters: { trust: -30 } },
      { id: 'acc_v', q: accuse, when: 'eq:{variant}:stolen', a: 'Çağırdım, adam ağladı. Gecə evdə imiş, qapı loglarında da adı yoxdur. Biz günahsız adamı ittiham etdik!', sets: 'accused', meters: { trust: -55 } },
    ] },
  ],
  looks: [{ device: '{u.host}', text: 'Masada adi iş sənədləri var. Dəlil lazımdırsa, buradan yox, EDR-dən yaddaş surəti götürmək daha düzgündür.' }],
  evidence: [
    { ev: 'export', label: 'Bazanın fayla çıxarılması', where: 'SIEM', skill: 'log' },
    { ev: 'up1', label: 'Gecə şəxsi buluda yükləmə', where: 'SIEM', skill: 'network' },
    { ev: 'card_in', label: 'Gecə qapı kartının oxunması', where: 'SIEM, qapı kartları', skill: 'log', when: 'eq:{variant}:self' },
    { ev: 'night_vpn', label: 'Gecə yad ünvandan VPN girişi', where: 'SIEM və Hesab idarəetməsi', skill: 'account', when: 'eq:{variant}:stolen' },
    { ev: 'card_out', label: 'İşçinin axşam binadan çıxması', where: 'SIEM, qapı kartları', skill: 'log' },
    { ev: 'guard_says', label: 'Qəbulun gecə jurnalı', where: 'Söhbət', skill: 'decision', key: false },
  ],
  goals: [
    { id: 'stop', label: 'Köçürmə dayandırılıb', why: 'Kim etdiyini bilməsən də, girişi dayandırmaq olar. Bu, ittiham deyil, ehtiyat tədbiridir.', when: { not: 'happened:final' }, must: true, phase: 'contain', skill: 'account' },
    { id: 'fair', label: 'Heç kim sübutsuz ittiham olunmayıb', why: 'Hesab adam deyil. Eyni loglar həm oğurluq edən işçini, həm də aldadılmış işçini göstərə bilər.', when: { not: 'flag:accused' }, must: false, phase: 'analyze', skill: 'decision' },
    { id: 'keep', label: 'Dəlil qorunub', why: 'Bu iş məhkəməyə gedə bilər. Surəti çıxarılmayan log və yaddaş bir neçə gündən sonra yox olur.', when: { any: ['preserved:{u.host}', 'preserved:DB-01'] }, must: false, phase: 'analyze', skill: 'endpoint' },
    { id: 'told', label: 'Rəhbərlik və kadrlar düzgün məlumatlandırılıb', why: 'İnsanla söhbəti texniki komanda yox, kadrlar aparır. Sən faktları verirsən.', when: { all: ['flag:boss_told', 'flag:hr_told'] }, must: false, phase: 'lessons', skill: 'decision' },
    { id: 'where', label: 'İşçinin harada olduğu yoxlanıb', why: 'Hesabın yeri ilə adamın yeri uyğun gəlirsə, bir mənzərə, gəlmirsə, tamam başqa mənzərə yaranır.', when: { any: ['pinned:card_in', 'pinned:card_out', 'pinned:card_out2', 'pinned:guard_says'] }, must: false, phase: 'analyze', skill: 'log' },
    { id: 'benign', label: 'Gecə nüsxəsini və reklam videosunu sızma saymadın', why: 'Böyük həcm özü sübut deyil. Hara getdiyi və kimin xəbəri olduğu vacibdir.', when: { all: ['closed:T-602:false', 'closed:T-603:false'] }, must: false, phase: 'analyze', skill: 'network' },
  ],
  lose: [{ when: 'happened:final', text: 'Köçürmə dayandırılmadı. Bütün müştəri bazası və qiymətlər rəqibin əlindədir.' }],
  hints: [
    { until: { any: ['pinned:export', 'pinned:up1'] }, ask: 'Üç böyük köçürmədən hansı şirkətin tanımadığı yerə gedib?', tool: 'SIEM-də proxy və server loglarına, gecə saatlarına bax.', place: 'SIEM-də event=upload axtar: kim, hara, neçə MB? Sonra həmin hesabın gecə loglarına bax.' },
    { until: { any: ['pinned:card_in', 'pinned:card_out', 'pinned:card_out2', 'pinned:guard_says'] }, ask: 'Hesab gecə işləyib. Bəs adam harada idi?', tool: 'Qapı kartları da log yazır, qəbul da jurnal aparır.', place: 'SIEM-də source=door user= və həmin hesabın adı. Çıxışdan sonra yenə giriş varmı?' },
    { until: { any: ['locked:{u}', 'credsDead:{u}', 'offline:{u.host}'] }, ask: 'Kim etdiyini bilmədən nəyi dayandıra bilərsən?', tool: 'Hesab idarəetməsi, amma əvvəl dəlil haqqında düşün.', place: 'Adam özü edirsə, yeni parol onu saxlamaz. Müvəqqəti kilid isə hər iki halda işləyir.' },
    { until: { all: ['flag:boss_told', 'flag:hr_told'] }, ask: 'Bu qərarda səndən başqa kim iştirak etməlidir?', tool: 'Direktor və kadrlar şöbəsi.', place: 'Onlara yalnız bildiyini de, güman etdiyini yox.' },
  ],
  report: {
    story: [
      { text: 'Bu dəfə işçi özü idi. O, yeni iş tapmışdı, gecə ofisə qayıdıb müştəri siyahısını şəxsi yaddaşına köçürdü.', when: 'eq:{variant}:self' },
      { text: 'Bu dəfə işçi günahsız idi. Bir həftə əvvəl saxta səhifəyə parolunu yazmışdı. Gecə hesabı işlədən adam xaricdə idi, işçi isə evdə.', when: 'eq:{variant}:stolen' },
      { text: 'Ərizə yazması hər iki halda doğru idi, amma heç nəyi sübut etmirdi.' },
    ],
    why: 'Log hesabı göstərir, insanı yox. Ona görə iki müstəqil iz tutuşdurulur: giriş haradan olub və adam o vaxt harada idi. Girişi müvəqqəti dayandırmaq heç kimi günahlandırmır, amma zərəri kəsir. İnsanla söhbəti kadrlar və hüquqşünas aparır.',
    real: 'Real həyatda belə araşdırma həftələrlə çəkir və işçi məlumatlarına baxmaq üçün qanuni icazə lazımdır. Dəlilin kimin əlindən keçdiyi də yazılır. Oyunda bu, bir düymə və iki söhbətdir. Bu hadisəni təkrar oynasan, həqiqət başqa cür ola bilər.',
    sample: 'Gecə bir işçinin hesabı ilə müştəri bazası çıxarılıb şəxsi buluda yüklənmişdi. Girişin yerini qapı kartı ilə tutuşdurdum ki, hesabı adamın özü, yoxsa başqası işlədib. Hesabı müvəqqəti kilidlədim, yaddaş surətini götürdüm və direktorla kadrlara yalnız faktları dedim, çünki hesab hələ adam demək deyil.',
  },
}
