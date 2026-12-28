export interface Playbook { id: string; title: string; what: string; where: string[]; signs: string[]; think: string[]; care: string }

/** Təlimat cavabı demir: konkret ad, IP və domen burada olmamalıdır (testlə yoxlanır). */
export const PLAYBOOKS: Playbook[] = [
  {
    id: 'yoxlama', title: 'Siqnal necə yoxlanır',
    what: 'Siqnal "burada nəsə adi deyil" deməkdir, "hücum var" yox. Qapının zəngi kimidir: baxmadan kim olduğunu bilmirsən. Çox vaxt gələn poçtalyon olur.',
    where: ['[[ticket|Tiket]] növbəsi: siqnal nədən danışır', '[[siem|SIEM]]: həmin vaxt, həmin ad ətrafında başqa nə yazılıb', 'Şəbəkə xəritəsi: ünvan hansı cihazındır', 'Telefon: cihazın yanındakı adam nə bilir'],
    signs: ['Eyni şeyin bərabər aralıqla təkrarlanması çox vaxt proqramdır, insan deyil', 'Gözləmədiyin yerdən və ya vaxtda gələn giriş', 'İşçinin dediyi ilə [[log|logun]] uyğun gəlməməsi'],
    think: ['Bu hadisənin adi, zərərsiz izahı varmı?', 'Həmin izahı nə təsdiqləyər, nə təkzib edər?'],
    care: 'Səbəbini bilmədən hesabı və ya cihazı bağlasan, kiminsə işi dayanar. Əvvəl bax, sonra toxun.',
  },
  {
    id: 'mektub', title: 'Şübhəli məktub',
    what: '[[phishing|Phishing]] özünü tanış adam kimi göstərən məktubdur. Qapıya gələn və "mən qaz idarəsindənəm" deyən adam kimi: forması ola bilər, amma vəsiqəsini soruşmaq lazımdır.',
    where: ['Poçt təhlükəsizliyi: məktubun mətnindən çox başlıqları', 'Reputasiya yoxlaması: keçidin apardığı yer nə vaxtdan var', '[[siem|SIEM]]: məktubdan sonra kim hara girib', 'Hesab idarəetməsi: sonra həmin adamların hesabında nə olub'],
    signs: ['Göndərənin adı ilə ünvanı həmişə üst-üstə düşmür. Bu özü sübut deyil, amma niyə belə olduğunu soruşmağa dəyər', '[[replyto|Cavab ünvanının]] başqa yerə getməsi', '[[spf|SPF]], [[dkim|DKIM]] və [[dmarc|DMARC]] yoxlamasının alınmaması', 'Keçidin yazısı ilə əsl ünvanının fərqli olması', 'Tələsdirən, qorxudan və ya parol istəyən mətn'],
    think: ['Məktub kimlərə gedib və kim artıq nəsə edib?', 'Parolu biləndən sonra hücumçu harada görünərdi?', 'Parol dəyişəndə nə bağlanır, nə açıq qalır?'],
    care: 'Real təchizatçılar da pis yazır və tələsdirir. Lazımlı məktubu geri çəksən, ödəniş gecikər və işçilər sənə daha az inanar.',
  },
  {
    id: 'girisler', title: 'Uğursuz girişlər',
    what: 'Uğursuz giriş ən adi hadisədir: hamı parolunu səhv yığır. Maraqlı olan nümunədir. Bir adam öz qapısını üç dəfə aça bilmirsə, açarı səhvdir. Bir adam yüz qapını bir dəfə yoxlayırsa, bu başqa məsələdir.',
    where: ['[[siem|SIEM]]: cəhdləri ünvana, hesaba və vaxta görə qruplaşdır', 'Hesab idarəetməsi: uğurlu giriş haradan olub', 'Reputasiya yoxlaması: mənbə haqqında nə məlumdur', 'Telefon: hesabın sahibi bu vaxt harada idi'],
    signs: ['Bir mənbədən çoxlu fərqli hesaba az sayda cəhd ([[spray|password spraying]])', 'Bir hesaba dalbadal çoxlu cəhd ([[brute|brute force]])', 'Uzun uğursuz sıradan sonra bir uğurlu giriş', 'Bərabər aralıqla təkrarlanan cəhd: çox vaxt köhnə parolla qalmış proqramdır'],
    think: ['Bu cəhdləri birləşdirən nədir: hesab, mənbə, yoxsa vaxt?', 'Onlardan biri alınıbsa, bunu necə görərdin?', 'Mənbə dəyişsə, sənin gördüyün tədbir yenə işləyərmi?'],
    care: 'Bütün hesabları [[lockout|kilidləmək]] hücumçunu yox, şirkəti dayandırır. Mənbəni bloklamaq da tək başına çatmaya bilər: ünvan asan dəyişir.',
  },
  {
    id: 'usb', title: 'Kompüterdə naməlum proqram',
    what: '[[malware|Zərərli proqram]] kompüterə dəvətsiz girən qonaqdır. Sakit oturur, çölə xəbər göndərir və qonşu otağa keçməyə çalışır.',
    where: ['[[edr|EDR]]: nə işləyir, onu nə işə salıb, hansı fayllar yaranıb', '[[siem|SIEM]]: cihazın çölə əlaqələri, xarici yaddaşın qoşulması', 'Şəbəkə xəritəsi: cihaz kimlərlə danışır', 'Masanın özü: işçi ilə üz-üzə söhbət telefondan çox şey deyir'],
    signs: ['İmzasız proqramın istifadəçi qovluğundan işləməsi', '[[tree|Proses ağacında]] qəribə ata-övlad: biri digərini niyə işə salsın?', 'Eyni ünvana bərabər aralıqla kiçik sorğular ([[beaconing]])', 'Bir ofis kompüterinin başqa ofis kompüterinə qoşulması', '[[remote|Uzaqdan idarəetmə]] proqramı: İT də işlədir, hücumçu da'],
    think: ['Bu proqram haradan gəlib?', 'Bu cihaz başqa hansı cihaza toxunub?', 'Cihazı söndürsən, nə itirərsən?'],
    care: '[[isolate|Təcrid]] cihazı şəbəkədən ayırır, amma yaddaşındakı izləri saxlayır. Söndürmək [[memory|yaddaş dəlilini]] silir. Tapılan fləşkanı yoxlamaq üçün başqa kompüterə taxma.',
  },
  {
    id: 'ddos', title: 'Sayt açılmır',
    what: '[[ddos|DDoS]] saytı sındırmır, onu boğur. Dükanın qapısını heç nə almayan yüz adam tutub, əsl müştəri içəri keçə bilmir.',
    where: ['[[firewall|Firewall]]: trafik hansı qruplardan ibarətdir, hər qrup nə istəyir', 'Telefon: bu gün gözlənilən bir hadisə varmı', '[[siem|SIEM]]: sayta bağlı başqa, səssiz hadisələr', 'Rəhbər otağı: pul və müştəri ilə bağlı qərarlar'],
    signs: ['Eyni səhifəni dayanmadan istəyən çoxlu ünvan', 'Heç nə almayan, giriş etməyən "ziyarətçilər"', 'Bütün diqqət bir yerə yönələndə başqa yerdə baş verən kiçik hadisə', 'Kampaniya və ya bayram günü trafikin öz-özünə artması tamam normaldır'],
    think: ['Hansı sorğular müştəridən gəlir, bunu nə göstərir?', 'Səs-küy kiməsə nəyisə gizlətməyə kömək edirmi?', 'Hansı tədbir müştərini də çöldə qoyar?'],
    care: 'Hamını bloklasan, saytı hücumçunun əvəzinə özün bağlamış olursan. Minlərlə ünvanı tək-tək bloklamaq isə vaxt itkisidir.',
  },
  {
    id: 'sizma', title: 'Məlumat çölə gedir',
    what: '[[exfil|Məlumat sızması]] sənədlərin icazəsiz binadan çıxarılması kimidir. Açar işçinin olsa da, onu kimin işlətdiyi hələ bəlli deyil.',
    where: ['[[siem|SIEM]]: böyük həcm, qeyri-adi saat, tanımadığın xidmət', 'Hesab idarəetməsi: giriş haradan və hansı cihazdan olub', 'Qapı kartı logları: adam o vaxt binada idimi', 'Rəhbərlik və kadrlar: bu işçi haqqında yalnız onların bildiyi nədir'],
    signs: ['Gecə və ya istirahət günü böyük köçürmə', 'İşinə aid olmayan məlumata baxmaq', 'Şəxsi [[cloud|bulud yaddaşına]] göndərmə', 'Hesab bir yerdə, adam başqa yerdə', 'Gecə işləyən köçürmə planlı nüsxə də ola bilər'],
    think: ['"Bu hesab etdi" ilə "bu adam etdi" arasında fərq nədir?', 'Hansı iki dəlil bir-birini təsdiqləyir, hansı ziddir?', 'Dəlil itməmiş girişi necə dayandırmaq olar?'],
    care: 'Dəlil tam olmadan heç kimi ittiham etmə. Səhv ittiham insanın həyatına toxunur, düzgün ittiham isə tələsik deyiləndə dəlili gizlətməyə vaxt verir.',
  },
  {
    id: 'ransomware', title: 'Fayllar açılmır',
    what: '[[ransomware|Ransomware]] faylları kilidləyib açar üçün pul istəyir. Kilid son addımdır: hücumçu ondan əvvəl binanı gəzib, açarları toplayıb və ehtiyat yolu bağlamağa çalışıb.',
    where: ['[[siem|SIEM]]: hansı hesab serverdən-serverə keçir', 'Hesab idarəetməsi: [[admin|administrator hesabı]] haradan işlədilir', '[[firewall|Firewall]]: [[segment|seqmentləri]] ayırmaq', 'Ehtiyat nüsxələr: tarix, [[integrity|bütövlük]], qoşulu olub-olmaması', 'Server otağı: kabellər və işıqlar'],
    signs: ['Serverlərin bir-birinin ardınca dayanması', 'Bir hesabın qısa vaxtda çox serverə girməsi', 'Nüsxələri silmək cəhdi', 'Ən təzə nüsxənin çıxarıldığı vaxt hücumçu artıq içəridə ola bilərdi'],
    think: ['Əvvəl nə dayanmalıdır: yayılma, yoxsa zərər?', 'Hücumçu haradan girib və o yol indi açıqdırmı?', 'Hansı nüsxəyə inanmaq olar və niyə?'],
    care: '[[foothold|Giriş nöqtəsini]] tapmadan bərpa etsən, hər şey yenidən kilidlənə bilər. Pul ödəmək faylların qayıdacağına zəmanət vermir.',
  },
]
