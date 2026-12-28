import type { ScenarioInput } from '../sim/schema'

export const h4: ScenarioInput = {
  id: 'h4', order: 4, day: 11, title: 'Sayt açılmır', level: 'Orta–yüksək', startHour: 12, minutes: 110, playbook: 'ddos', attack: ['T1498 Network Denial of Service', 'T1499 Endpoint Denial of Service'],
  brief: 'Bu gün marketinqin böyük endirimi var, sayt onsuz da dolu olacaqdı. İndi isə müştərilər yazır ki, səhifə açılmır. Firewall-da trafikə bax. Və bir şey: hamı eyni yerə baxanda, sən başqa yerə də bax.',
  cast: {
    mk: { pick: 'user', dept: ['Marketinq'] }, wh: { pick: 'user', dept: ['Logistika'] }, it: { pick: 'user', dept: ['İT'] },
    attIp: { pick: 'ip' }, b1: { pick: 'ip' }, b2: { pick: 'ip' }, b3: { pick: 'ip' }, b4: { pick: 'ip' }, b5: { pick: 'ip' }, b6: { pick: 'ip' },
    c1: { pick: 'num', min: 101, max: 140 }, c2: { pick: 'num', min: 141, max: 180 }, c3: { pick: 'num', min: 181, max: 240 }, disc: { pick: 'from', list: ['20', '25', '30'] },
  },
  noise: { web: 1.2 },
  events: [
    { id: 'flow_ok', type: 'traffic', at: -40, flow: 'kampaniya', label: 'Kampaniya səhifəsi', ips: '2 100-dən çox ünvan, hərəsi 5-10 sorğu', ipCount: 2100, sample: ['198.51.100.{c1}', '198.51.100.{c2}', '198.51.100.{c3}'], agent: 'müxtəlif brauzer və telefonlar', path: '/kampaniya → /sebet → /odenis', rps: 340, minutes: 160 },
    { id: 'flow_bad', type: 'traffic', at: -4, jitter: 1, hostile: true, flow: 'axtaris', label: 'Axtarış səhifəsi', ips: '1 800 ünvan, hərəsi dəqiqədə 45 sorğu', ipCount: 1800, sample: ['{b1}', '{b2}', '{b3}'], agent: 'hamısında eyni: Browser/1.0', path: '/axtaris?q=... (yalnız bu səhifə)', rps: 1400, minutes: 120, truth: 'Minlərlə yoluxmuş kompüter saytın ən ağır səhifəsini dayanmadan istəməyə başladı' },
    { id: 'flow_bad2', type: 'traffic', at: 11, jitter: 2, hostile: true, flow: 'ana', label: 'Ana səhifə, təkrar', ips: '1 200 ünvan, hərəsi dəqiqədə 45 sorğu', ipCount: 1200, sample: ['{b4}', '{b5}', '{b6}'], agent: 'boş', path: '/ (səhifəni açır, şəkilləri yükləmir)', rps: 900, minutes: 120, truth: 'İkinci dalğa ana səhifəyə yönəldi' },
    { id: 'flood_log', type: 'log', at: -3, repeat: { every: 6, count: 18 }, hostile: true, source: 'web', event: 'http_request', host: 'WEB-01', ip: '{b1}', domain: '{site}', msg: 'GET /axtaris?q=a 503 agent="Browser/1.0" note="sampled 1/5000"' },
    { id: 'web_try', type: 'login', at: 14, repeat: { every: 2.6, count: 8, jitter: 0.6 }, hostile: true, user: 'webadmin', service: 'site-panel', target: 'WEB-01', ip: '{attIp}', ok: false, geo: 'xarici, ilk dəfə', agent: 'Browser/Linux', truth: 'Səs-küyün içində kimsə saytın idarə panelinə parol yoxlayırdı' },
    { id: 'web_in', type: 'login', at: 36, jitter: 1, hostile: true, user: 'webadmin', service: 'site-panel', target: 'WEB-01', ip: '{attIp}', stolen: true, session: 'sw', geo: 'xarici, ilk dəfə', agent: 'Browser/Linux', truth: 'Hücumçu saytın idarə panelinə girdi' },
    { id: 'web_file', type: 'file', at: 47, hostile: true, device: 'WEB-01', user: 'webadmin', path: '/sayt/panel/yardim-kohne', action: 'create', hash: 'aa55aa55bb66bb66cc77cc77dd88dd88', via: { session: 'sw' }, truth: 'Serverdə özünə gizli giriş faylı qoydu', meters: { data: -8 } },
    { type: 'ticket', at: 0, ticket: 'T-501', prio: 'P1', real: true, title: 'Sifariş saytı açılmır', body: 'Müştəri xətti: 15 dəqiqədə 23 şikayət. Səhifə ya çox gec açılır, ya da xəta verir.' },
    { type: 'ticket', at: 1, ticket: 'T-502', prio: 'P2', real: false, title: 'Kampaniya səhifəsində sorğu artımı', body: 'Avtomatik siqnal: /kampaniya səhifəsinə adi gündən 40 dəfə çox sorğu gəlir.' },
    { type: 'ticket', at: 9, ticket: 'T-503', prio: 'P3', real: false, title: 'Anbar sistemi yavaşdır', body: '{wh.name} (Logistika): "Anbar proqramı bu gün ləng açılır. Bu da hücumdur?"' },
    { type: 'ticket', at: 22, ticket: 'T-504', prio: 'P4', real: true, title: 'webadmin: uğursuz girişlər', body: 'Avtomatik siqnal: sayt idarəetmə panelində bir neçə uğursuz giriş.' },
    { type: 'call', at: 8, who: 'rehber', text: 'Kampaniya günü sayt açılmır! Mənə nə baş verdiyini kim izah edəcək?', when: { not: 'siteOk' } },
    { id: 'angry', type: 'step', at: 42, when: { not: 'siteOk' }, truth: 'Müştərilər rəqib saytlara keçdi', meters: { trust: -12 } },
    { id: 'angry2', type: 'step', at: 75, when: { not: 'siteOk' }, truth: 'Kampaniya boşa çıxdı, iki böyük müştəri müqaviləni dayandırdı', meters: { trust: -20, business: -15 } },
  ],
  reputation: [
    { key: '{attIp}', kind: 'ip', verdict: 'suspicious', note: 'Sayt panellərinə parol yoxlaması ilə bağlı bir neçə şikayət.' },
    { key: '{b1}', kind: 'ip', verdict: 'suspicious', note: 'Yoluxmuş ev kompüteri kimi qeyd olunub. DDoS trafikində görünüb.', ev: 'rep_bot' },
    { key: '{b2}', kind: 'ip', verdict: 'suspicious', note: 'Yoluxmuş kamera. DDoS trafikində görünüb.' },
    { key: '{b4}', kind: 'ip', verdict: 'unknown', note: 'Ev interneti ünvanı. Məlumat yoxdur.' },
    { key: '198.51.100.{c1}', kind: 'ip', verdict: 'clean', note: 'Mobil operator ünvanı. Arxasında çoxlu adi istifadəçi olur.' },
    { key: '198.51.100.{c2}', kind: 'ip', verdict: 'clean', note: 'Ev interneti ünvanı. Şikayət yoxdur.' },
    { key: 'aa55aa55bb66bb66cc77cc77dd88dd88', kind: 'hash', verdict: 'unknown', note: 'Bu fayl heç bir bazada yoxdur.' },
  ],
  dialogs: [
    { who: '{mk}', open: 'Salam! Kampaniya barədədirsə, bu gün başım qarışıqdır.', nodes: [
      { id: 'camp', q: 'Bu gün saytda çox adam gözləyirdiniz?', a: 'Əlbəttə! {disc}% endirim başlayıb, saat 11-dən reklam gedir. Adamlar kampaniya səhifəsinə girir, səbətə atır, alır. Onları kəsməyin!', ev: 'camp_says' },
    ] },
    { who: '{wh}', open: 'Anbardan danışıram.', nodes: [
      { id: 'slow', q: 'Anbar proqramı nə vaxtdan yavaşdır?', a: 'Səhərdən. Əslində həmişə ayın bu günləri belə olur, hesabat hazırlanır. Sadəcə sayt xəbərini eşidib narahat oldum.', ev: 'wh_says' },
    ] },
    { who: '{it}', open: 'İT, eşidirəm.', nodes: [
      { id: 'panel', q: 'webadmin hesabını bu gün kim işlədib?', a: 'Heç kim. Saytı podratçı yığıb, o hesab ondan qalıb. Parolu da onun vaxtındandır, düzü.', ev: 'it_panel' },
      { id: 'scrub', q: 'DDoS qoruma xidmətimiz varmı?', a: 'Müqavilə var, amma işə salınanda pul gedir. Bunun üçün direktorun razılığı lazımdır.' },
    ] },
    { who: 'rehber', open: 'Buyurun, qısa deyin: nə baş verir və məndən nə lazımdır?', nodes: [
      { id: 'explain', q: 'Sayta eyni anda minlərlə yad kompüter girib yeri tutub. Heç nə sındırılmayıb, sadəcə qapını kəsiblər.', a: 'Aydın oldu. Yəni məlumatlarımız yerindədir, amma müştəri içəri girə bilmir. Bəs həlli?', sets: 'boss_told' },
      { id: 'scrub', q: 'Trafiki təmizləyən xidmətimiz var. Ödənişlidir, amma əsl müştərilər sayta girə biləcək. Razısınız?', a: 'Kampaniya günü itirdiyimiz bundan çoxdur. Razıyam, işə salın və nəticəni mənə deyin.', sets: 'scrub_ok' },
      { id: 'close', q: 'Bəlkə saytı bir neçə saatlıq tam bağlayaq?', a: 'Onda onlar istədiyinə çatmırmı? Başqa yol tapın, bağlamaq sonuncu variantdır.' },
      { id: 'silent', q: 'Bu səs-küyün altında kimsə saytın idarə panelinə girməyə çalışır, onu da araşdırırıq.', when: { any: ['pinned:web_try', 'pinned:web_in'] }, a: 'Yaxşı ki, ora da baxırsınız. Nə lazımdırsa, edin.', meters: { trust: 4 } },
    ] },
  ],
  evidence: [
    { ev: 'flow_bad', label: 'Bir səhifəni eyni proqramla dayanmadan istəyən qrup', where: 'Firewall', skill: 'network' },
    { ev: 'flow_ok', label: 'Alış edən əsl müştərilərin trafiki', where: 'Firewall', skill: 'network' },
    { ev: 'camp_says', label: 'Marketinqin kampaniya barədə sözü', where: 'Söhbət', skill: 'decision', key: false },
    { ev: 'web_try', label: 'İdarə panelinə səssiz giriş cəhdləri', where: 'SIEM və Hesab idarəetməsi', skill: 'log' },
    { ev: 'web_in', label: 'Həmin ünvandan uğurlu giriş', where: 'SIEM və Hesab idarəetməsi', skill: 'account', when: 'happened:web_in' },
  ],
  goals: [
    { id: 'site', label: 'Sayt müştərilərə açıqdır', why: 'DDoS-da qələbə hücumu "məhv etmək" deyil, xidməti ayaqda saxlamaqdır.', when: 'siteOk', must: true, phase: 'recover', skill: 'network' },
    { id: 'silent', label: 'Səssiz giriş tapılıb və bağlanıb', why: 'Böyük səs-küy bəzən diqqəti yayındırmaq üçündür. Kiçik tiket böyük tiketdən təhlükəli ola bilər.', when: { any: [{ not: 'happened:web_in' }, { all: ['credsDead:webadmin', { not: 'hostileSession:webadmin' }] }] }, must: false, phase: 'analyze', skill: 'account' },
    { id: 'boss', label: 'Rəhbərlik vəziyyəti bilirdi', why: 'Pul və müştəri ilə bağlı qərarı sən yox, rəhbər verir. Sənin işin ona aydın seçim təqdim etməkdir.', when: { any: ['flag:boss_told', 'flag:scrub_ok'] }, must: false, phase: 'contain', skill: 'decision' },
    { id: 'limit', label: 'Hücum trafiki müştəri trafikindən ayrılıb', why: 'Ünvanları tək-tək bloklamaq minlərlə mənbədə işləmir. Davranışa görə ayırmaq işləyir.', when: { any: ['rateLimit', 'scrub'] }, must: false, phase: 'contain', skill: 'network' },
    { id: 'benign', label: 'Kampaniyanı və ləng anbar proqramını hücum saymadın', why: 'Hadisə günü hər problem hücum kimi görünür. Kampaniya trafikini kəsmək müştərini qovmaq olardı.', when: { all: ['closed:T-502:false', 'closed:T-503:false'] }, must: false, phase: 'analyze', skill: 'decision' },
  ],
  lose: [],
  carry: [{ flag: 'door_web', when: { all: ['happened:web_in', { any: ['hostileSession:webadmin', { not: 'credsDead:webadmin' }] }] } }],
  hints: [
    { until: { any: ['pinned:flow_bad', 'rateLimit', 'scrub'] }, ask: 'Sayta gələnlərin hamısı eyni işi görür?', tool: 'Firewall trafiki qruplara bölüb göstərir.', place: 'Firewall-da qrupların "Nə istəyir" və "Proqram" sütunlarını müqayisə et: hansı qrup nəsə alır?' },
    { until: 'siteOk', ask: 'Əsl müştərini çöldə qoymadan yükü necə azaltmaq olar?', tool: 'Firewall-da iki tədbir var, biri pul tələb edir. Pul qərarını kim verir?', place: 'Sürət limiti kömək edir, amma çatmaya bilər. Direktorla danış, sonra qoruma xidmətini işə sal.' },
    { until: { any: ['pinned:web_try', 'pinned:web_in'] }, ask: 'Hamı sayta baxır. Bu vaxt başqa nə baş verir?', tool: 'Tiketlərin ən aşağı prioritetlisinə də bax.', place: 'SIEM-də event=login_* user=webadmin axtar. Kim, haradan və nə vaxt?' },
    { until: { all: ['credsDead:webadmin', { not: 'hostileSession:webadmin' }] }, ask: 'Bu hesabı kim işlətməlidir və kim işlədir?', tool: 'Hesab idarəetməsində xidmət hesabları da var.', place: 'webadmin hesabının girişlərinə və açıq sessiyalarına bax.' },
  ],
  report: {
    story: [
      { text: 'Endirim günü sayta minlərlə yoluxmuş kompüterdən saxta sorğu göndərildi. Eyni vaxtda əsl müştərilər də gəlirdi.' },
      { text: 'Hamı sayta baxanda başqa bir ünvan sakitcə saytın idarə panelinə parol yoxlayırdı. Parol köhnə podratçıdan qalmışdı.' },
      { text: 'O giriş fərq edilmədi. Hücumçunun veb serverdə açarı var.', when: { all: ['happened:web_in', { any: ['hostileSession:webadmin', { not: 'credsDead:webadmin' }] }] } },
    ],
    why: 'Trafikin çoxluğu özü hücum deyil: kampaniya da çox trafik gətirir. Fərqi davranış göstərir. Müştəri səhifələr arasında gəzir və alır, hücum isə eyni şeyi təkrarlayır. Yükü azaldan tədbir müştərini içəridə saxlamalıdır, ona görə bağlamaq yox, süzmək lazımdır.',
    real: 'Real DDoS trafikində qruplar belə səliqəli görünmür, onları ayırmaq üçün analitiklər provayderlə birlikdə işləyir. Qoruma xidmətinə keçid də bəzən bir saata yaxın çəkir. Oyunda 3 dəqiqədir.',
    sample: 'Saytı eyni səhifəni eyni proqramla istəyən minlərlə ünvan boğmuşdu, kampaniya səhifəsinə gələnlər isə əsl müştəri idi. Sürət limiti qoydum, direktorla razılaşıb qoruma xidmətini işə saldım. Bu vaxt idarə panelinə yad ünvandan giriş olduğunu gördüm və webadmin hesabını bağladım, çünki səs-küy diqqəti yayındırırdı.',
  },
}
