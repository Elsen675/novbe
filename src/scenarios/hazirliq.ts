import type { ScenarioInput } from '../sim/schema'

export const hazirliq: ScenarioInput = {
  id: 'hazirliq', order: 0, day: 1, title: 'Hazırlıq: ilk gün', level: 'Cəzasız', startHour: 9.5, minutes: 240, playbook: 'yoxlama', tutorial: true,
  brief: 'Xoş gəlmisən. Mən Rauf, baş analitikəm. Bu gün hücum yoxdur, sadəcə ofisi və alətləri tanıyırsan. Balaca bir real iş də var: skanerdən gələn siqnal. Onu axıra qədər özün apar. Tələsmə, bu gün heç nə xarab olmur.',
  cast: { x: { pick: 'user', dept: ['Logistika', 'Satış'] }, n: { pick: 'num', min: 11, max: 19 } },
  noise: { web: 1.2 },
  events: [
    { id: 'scan_fail', type: 'login', at: -28, repeat: { every: 4, count: 7, jitter: 0.5 }, user: 'svc.scan', device: '{x.host}', target: 'FILE-01', service: 'file-share', ok: false, reason: 'bad_password', agent: 'ScanTool' },
    { type: 'ticket', at: 0, ticket: 'T-101', prio: 'P3', real: false, title: 'svc.scan hesabı girə bilmir', body: 'Avtomatik siqnal: svc.scan hesabı fayl serverinə dalbadal uğursuz giriş edir. Hansı kompüterdən gəldiyini və səbəbini tap.' },
  ],
  dialogs: [
    { who: '{x}', open: 'Salam! Sən təzə təhlükəsizlik analitikisən? Xoş gəldin.', nodes: [
      { id: 'scan', q: 'Kompüterindən skaner hesabı girməyə çalışır. Bu barədə nə bilirsən?', a: 'Hə, mənim masamda sənəd skaneri var. İT dünən onun parolunu dəyişdi, deyəsən proqramda köhnə parol qalıb. Skan etdiyim sənədlər qovluğa düşmür.', ev: 'x_says' },
      { id: 'other', q: 'Bu səhər qeyri-adi nəsə olub?', a: 'Yox, skanerdən başqa hər şey qaydasındadır.' },
    ] },
    { who: 'rauf', open: 'Nə lazımdır, soruş. İlk gündür, utanma.', nodes: [
      { id: 'job', q: 'Bizim işimiz əslində nədir?', a: 'Siqnal gəlir, biz soruşuruq: bu nədir, kimdir, zərərlidir? Çox vaxt cavab "adi işdir" olur. Əsas məsələ bunu dəlillə deməkdir.' },
      { id: 'false', q: 'Yalançı həyəcan pis şeydir?', a: 'Yox. Tiketi səbəbini yazıb bağlayırsansa, işini görmüsən. Pis olan yoxlamadan bağlamaqdır.' },
    ] },
  ],
  evidence: [
    { ev: 'scan_fail', label: 'Uğursuz girişlərin logu', where: 'SIEM', skill: 'log' },
    { ev: 'x_says', label: 'İşçinin izahı', where: 'Söhbət', skill: 'decision' },
  ],
  tasks: [
    { text: 'Ofisi gəz: açıq ofisə çıx', how: 'W A S D ilə yeri, siçanla bax. SOC otağının qapısından dəhlizə, oradan açıq ofisə keç.', done: 'visited:open' },
    { text: 'Server otağına bax', how: 'Dəhlizdə "Server otağı" yazılan qapıya yaxınlaş, E ilə kartını oxut.', done: 'visited:server' },
    { text: 'Masana otur və tiketi üzərinə götür', how: 'SOC otağında masana yaxınlaş, E bas. Tiket növbəsində gələn siqnalı aç.', done: { any: ['pinned:scan_fail', 'closed:T-101'] } },
    { text: 'Uğursuz girişin logunu tap və bərkit', how: 'SIEM-i aç. Axtarışa hesabın adını yaz. Sətri seçib "Dəlil kimi bərkit" düyməsini bas.', done: 'pinned:scan_fail' },
    { text: 'IP kimə aiddir? Cihazı tap və bərkit', how: 'Logdakı daxili IP-ni yadda saxla, Şəbəkə xəritəsində axtar.', done: 'pinnedKey:device:{x.host}' },
    { text: 'Həmin işçidən soruş', how: 'Telefon alətindən zəng et və ya masasına get. Vacib cavabı da bərkitmək olur.', done: 'talked:{x}:scan' },
    { text: 'Tiketi dəlillə bağla', how: 'Tiketə qayıt. Topladıqlarına bax: bu real hadisədir, yoxsa yalançı həyəcan? Dəlilləri qoş, səbəbini öz sözünlə yaz.', done: 'closed:T-101' },
  ],
  goals: [
    { id: 'log', label: 'Siqnalın logunu tapdın', why: 'Hər araşdırma siqnalın arxasındakı ilk sətirdən başlayır.', when: 'pinned:scan_fail', must: false, phase: 'detect', skill: 'log' },
    { id: 'owner', label: 'IP-nin sahibini müəyyən etdin', why: 'IP təkcə rəqəmdir. Onu cihaza və insana bağlayanda məna qazanır.', when: 'pinnedKey:device:{x.host}', must: false, phase: 'analyze', skill: 'network' },
    { id: 'close', label: 'Tiketi düzgün bağladın', why: 'Səbəb bəlli oldu: köhnə parol. Hücum deyildi, amma səbəb yazılmasaydı, sabah başqası eyni işi yenidən görərdi.', when: 'closed:T-101:false', must: false, phase: 'lessons', skill: 'decision' },
  ],
  lose: [],
  hints: [
    { until: 'pinned:scan_fail', ask: 'Tiketdə hansı hesabın adı var? O ad başqa harada görünə bilər?', tool: 'Bütün sistemlərin logları SIEM-də yığılır.', place: 'SIEM axtarışına user=svc.scan yaz və çıxan sətirlərin birini seç.' },
    { until: 'pinnedKey:device:{x.host}', ask: 'Logda hansı kompüterin ünvanı yazılıb?', tool: 'Şəbəkə xəritəsində hər cihazın IP-si və sahibi göstərilir.', place: 'Xəritənin axtarış yerinə logdakı 10.0.50 ilə başlayan ünvanı yaz.' },
    { until: 'talked:{x}:scan', ask: 'Cihazın yanında kim oturur və o nə bilir?', tool: 'Telefon alətində bütün işçilər var, ya da masasına get.', place: 'Xəritədə cihazın sahibini gördün. Həmin adamı telefonda axtar.' },
    { until: 'closed:T-101', ask: 'Topladığın üç şey birlikdə nə deyir?', tool: 'Tiket növbəsində bağlama bölməsi var.', place: 'Tiketi aç, aşağıda təsnifatı seç, dəlilləri qoş və səbəbi yaz.' },
  ],
  report: {
    story: [
      { text: 'Hücumçu yox idi. İT skaner hesabının parolunu dəyişmişdi, bir kompüterdəki proqramda isə köhnə parol qalmışdı.' },
      { text: 'Proqram hər bir neçə dəqiqədən bir köhnə parolla girməyə çalışırdı. SIEM bunu hücuma oxşadıb siqnal verdi.' },
    ],
    why: 'Siqnal hökm deyil, sualdır. Əvvəl logu tapdın, sonra ünvanı insana bağladın, sonra insandan səbəbi soruşdun. Bu ardıcıllıq bütün hadisələrdə eynidir. Yalnız ən sonda qərar verdin.',
    real: 'Real SOC-da belə tiketlər gündə onlarla olur və çoxu yalançı həyəcandır. Orada tiketi bağlayandan sonra İT-yə "skanerdə parolu yenilə" tapşırığı da göndərilir. Oyunda bu addım buraxılıb.',
    sample: 'svc.scan hesabı uğursuz giriş edirdi, çünki parol dəyişdirilmişdi, skaner proqramında isə köhnəsi qalmışdı. Bütün cəhdlər bir daxili kompüterdən, bərabər aralıqla gəlirdi və işçi bunu təsdiqlədi. Ona görə yalançı həyəcan kimi bağladım.',
  },
}
