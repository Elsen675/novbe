# NÖVBƏ: kiber təhlükəsizlik simulatoru (tam spesifikasiya)

Bu fayl Claude Code üçündür. Layihəni bu sənədə əsasən əvvəldən sona qədər özün qur. "NÖVBƏ" işçi addır, bir konfiqurasiya sabitində saxla ki, asan dəyişsin.

## 0. İş qaydası (Claude Code üçün)

1. Bölmə 12-dəki mərhələlərlə ardıcıl get. Hər mərhələnin sonunda typecheck, test və build keçməlidir, sonra git commit et.
2. Kiçik qərarları özün ver və `docs/DECISIONS.md`-ə bir sətirlə yaz. Yalnız geri qaytarılmayan və ya pul tələb edən işdə sual ver.
3. `docs/PROGRESS.md`-də görülən və qalan işi yaz ki, yeni sessiya oradan davam etsin.
4. Uğursuz testi silmə və keçmə, səbəbini düzəlt.
5. Sonda `README.md` yaz: Windows-da quraşdırma və işə salma, addım-addım, azərbaycanca.

## 1. Məqsəd

Oyunçu kiber təhlükəsizliyi demək olar ki, sıfırdan bilir və bu sahədə işləmək istəyir. O, quru izahla yox, işin özünü görərək öyrənməlidir.

Oyunçu orta ölçülü uydurma şirkətin ("Xəzər Loqistika", 60 işçi) təhlükəsizlik analitikidir. Birinci şəxsdən 3D ofisdə gəzir, növbə aparır, siqnalları araşdırır, hücumları dayandırır. Hadisələr sadədən ən təhlükəlisinə doğru gedir və bir-birinə bağlıdır.

**Uğur meyarı:** oyunu bitirən yeni başlayan log oxumağı, yalançı həyəcanı real hücumdan ayırmağı, təcrid–təmizləmə–bərpa ardıcıllığını və hər addımın səbəbini öz sözü ilə izah edə bilir.

## 2. Dəyişməz prinsiplər

1. **Təlimat cavabı demir.** Nəyə baxmağı və hansı əlamətlərin şübhəli olduğunu təxmini deyir. "Bu məktub saxtadır" və ya "bu IP-ni blokla" demir. Nəticəni oyunçu çıxarır.
2. **Variantlı test yoxdur.** "A, B, C seç" pəncərəsi olmasın. Oyunçu real alətlərlə işləyir, oyun dünyanın son vəziyyətini qiymətləndirir.
3. **Hər siqnal hücum deyil.** Siqnalların təxminən yarısı və ya çoxu zərərsizdir, amma inandırıcı görünür.
4. **Hər hərəkətin qiyməti var.** Serveri söndürmək hücumu dayandıra bilər, amma anbarı da dayandırır.
5. **Dəlil həmişə var.** Düzgün qərar üçün lazım olan məlumat oyunda tapılmalıdır. Şansla həll olunan hadisə yoxdur.
6. **Reallıq.** Terminlər, alətlər və ardıcıllıq real işdəki kimidir. Sadələşdirilən yer yekun hesabatda "Real həyatda" qeydi ilə açıq deyilir.
7. **Təhlükəsizlik.** Hər şey simulyasiyadır. Real zərərli kod, işlək exploit, real şəbəkə sorğusu, real skan yoxdur. IP-lər yalnız daxili (10.x) və sənədləşmə diapazonlarından (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24), domenlər `.example` sonluğundan olsun. Real şirkət və real insan adı işlətmə.

## 3. Texnologiya

- TypeScript (strict), Vite, React
- Three.js, React Three Fiber və drei ilə 3D
- Zustand (vəziyyət), Zod (ssenari yoxlaması)
- Vitest (məntiq), Playwright (brauzer testi)
- Backend yoxdur. Tam lokal işləyir, internet tələb etmir. Şriftlər və modellər layihənin içindədir.
- Yaddaş: localStorage, versiyalı sxem, oxuma və yazma try/catch içində

**Hədəf cihaz:** Windows noutbuk, i7-1255U, 16 GB RAM, Intel Iris Xe (ayrıca videokart yoxdur). Hədəf 1080p-də ən azı 45 FPS.

- Modelləri kodla, sadə həndəsə ilə qur (low-poly, səliqəli). Təkrarlanan əşyalar InstancedMesh olsun.
- Ekranda 150-dən az draw call, 200 mindən az üçbucaq, ən çoxu 1 kölgə salan işıq. Qalan işığı ucuz üsullarla et.
- Keyfiyyət ayarı: Aşağı / Orta / Yüksək. Oyunçu alət ekranında olanda 3D səhnənin render tezliyini azalt.

## 4. Ofis (3D məkan)

Bir mərtəbə, birinci şəxs görünüşü. WASD ilə yerimək, siçanla baxmaq, E ilə istifadə, Esc ilə ekrandan çıxmaq.

| Məkan | İçində | Oyundakı rolu |
|---|---|---|
| **SOC otağı** | Oyunçunun 2 monitorlu masası, divarda böyük şəbəkə xəritəsi, telefon, təlimat qovluğu | Əsas iş yeri |
| **Açıq ofis** | İşçilərin masaları və kompüterləri | İşçi ilə danışmaq, kompüterə fiziki baxmaq, kabeli çıxarmaq |
| **Server otağı** | Kartla açılan qapı, rəflər, yanıb-sönən işıqlar, firewall, switch, serverlər, ehtiyat nüsxə qurğusu | Serverə konsoldan girmək, kabeli ayırmaq, işıqlardan vəziyyəti görmək |
| **Rəhbər otağı** | İcraçı direktor | Böyük qərarları razılaşdırmaq, vəziyyəti sadə dillə izah etmək |
| **Qəbul və dəhliz** | Giriş, kart oxuyucusu | Fiziki təhlükəsizlik dəlilləri |

Ofis vəziyyəti əks etdirir: hücum genişləndikcə divardakı xəritədə qovşaqlar rəng dəyişir, telefonlar çalır, işçilər ayağa qalxır, yoluxmuş ekranlar dəyişir, serverin işıqları fərqli yanır. Rəngdən əlavə ikon və mətn də olsun.

Oturub alətlərdən istifadə edəndə monitor tam ekran, aydın oxunan 2D interfeysə keçir. 3D teksturada kiçik mətn oxutdurma.

## 5. Alətlər (iş masasındakı proqramlar)

Real alətlərin sadə qarşılıqlarıdır. Hər birinin adında kiçik "?" var: nə olduğunu və real işdəki adını bir-iki cümlə ilə deyir.

1. **Tiket növbəsi:** gələn siqnallar. Prioritet, status, qeydlər. Bağlayanda təsnifat seçilir (real hadisə / yalançı həyəcan) və səbəb üçün dəlillər qoşulur.
2. **SIEM (log axtarışı):** bütün sistemlərin logları bir yerdə. Vaxt, istifadəçi, cihaz, IP, hadisə növü üzrə filtr və sadə axtarış (`user=aysel event=login_failed`).
3. **EDR (kompüter nəzarəti):** cihaz siyahısı, proses ağacı, fayl və şəbəkə fəaliyyəti. Hərəkətlər: təcrid et, prosesi dayandır, faylı karantinə al, təcriddən çıxar.
4. **Poçt təhlükəsizliyi:** məktubun mətni, başlıqları (From, Reply-To, SPF/DKIM/DMARC nəticəsi), linkin əsl ünvanı, əlavələr. Hərəkətlər: hamıdan geri çək, göndəreni blokla.
5. **Hesab idarəetməsi:** istifadəçilər, girişlər, sessiyalar, MFA. Hərəkətlər: hesabı kilidlə, parolu sıfırla, sessiyaları bağla, MFA tələb et.
6. **Firewall:** qaydalar və trafik. Hərəkətlər: IP/domen blokla, sürət limiti, DDoS qoruma xidmətinə yönləndir, seqmenti ayır.
7. **Şəbəkə xəritəsi:** cihazlar, seqmentlər, canlı əlaqələr.
8. **Reputasiya yoxlaması:** domen, IP, fayl heşi haqqında məlumat (domenin yaşı, əvvəlki şikayətlər). Bəzən cavab "məlum deyil" olur.
9. **Ehtiyat nüsxələr:** nüsxələrin tarixi, bütövlük yoxlaması, bərpa.
10. **Telefon və mesaj:** işçilərlə dialoq. İşçi səhv xatırlaya, utandığından nəyisə gizlədə bilər.
11. **Dəftər:** oyunçu istənilən log sətrini "dəlil" kimi bərkidir. Dəlillərdən hadisənin vaxt xətti qurulur.

## 6. Təlimat qovluğu

Masanın üstündə 3D qovluqdur, alət ekranından da açılır (T). Real SOC-dakı "playbook" kimi yazılıb.

Hər hadisə növü üçün quruluş:
- **Bu nədir:** 2–3 sadə cümlə, gündəlik həyatdan bənzətmə
- **Hara baxmaq olar:** alətlərin adı, dəqiq filtr olmadan
- **Nə şübhə doğurur:** ümumi əlamətlər, "bunların hər biri zərərsiz də ola bilər" xəbərdarlığı ilə
- **Fikirləş:** 2–3 sual, cavabsız
- **Diqqət:** tələsik hərəkətin riski

Ton nümunəsi: "Göndərənin adı ilə ünvanı həmişə üst-üstə düşmür. Bu özü sübut deyil, amma niyə belə olduğunu soruşmağa dəyər."

**Lüğət:** oyundakı hər texniki terminin altı nöqtəli xətlidir. Kliklə sadə izah və bir misal çıxır. Terminin ingiliscə adı da göstərilir. İzah yeni izahsız termin işlətməsin.

**Kömək:** oyunçu ilişsə, baş analitik Rauf bəyə (uydurma personaj) zəng edə bilər. 3 pillə: yönləndirici sual, baxılacaq alət, konkret dəlilin yeri. Cavabı heç vaxt tam demir. Kömək yekunda qeyd olunur, amma cəza verilmir.

## 7. Hadisələr

Dərəcə artdıqca siqnal çoxalır, vaxt azalır, səhvin nəticəsi böyüyür. Hər hadisədə gizli həqiqət (nə baş verib), dəlillər, zərərsiz siqnallar, yayılma qaydası və bitmə şərtləri var.

### Hazırlıq: ilk gün (cəzasız)
Rauf bəy ofisi gəzdirir. Oyunçu alətləri kiçik real işlə öyrənir: bir log tapmaq, bir IP-nin kimə aid olduğunu müəyyən etmək, bir zərərsiz tiketi bağlamaq. Təxminən 10 dəqiqə, uzun mətn yoxdur.

### Hadisə 1: Şübhəli məktub (aşağı)
- **Həqiqət:** mühasibatlığa saxta faktura məktubu gəlib. Bir işçi linkə girib parolunu yazıb.
- **Dəlillər:** Reply-To fərqi, DMARC uğursuzluğu, yeni domen, işçinin həmin domenə girişi, sonra yad IP-dən giriş.
- **Zərərsiz siqnallar:** real təchizatçının pis tərtib olunmuş, "təcili" yazılmış fakturası; marketinq xidmətindən gələn məktub.
- **Yaxşı cavab:** məktubu hamıdan geri çəkmək, kimin kliklədiyini tapmaq, parolu sıfırlamaq, **açıq sessiyaları da bağlamaq**.
- **Öyrədir:** məktubu silmək kifayət deyil, kimin zərər gördüyünü də tapmaq lazımdır.
- **ATT&CK:** T1566 (Phishing), T1078 (Valid Accounts)

### Hadisə 2: Uğursuz girişlər (aşağı–orta)
- **Həqiqət:** password spraying. Çox hesaba az sayda ümumi parol yoxlanılır, bir hesab açılır.
- **Zərərsiz siqnallar:** məzuniyyətdən qayıdıb parolunu unudan işçi; köhnə parolla işləyən avtomatik xidmət.
- **Yaxşı cavab:** nümunəni görmək, uğurlu girişi tapmaq, həmin hesabı bağlamaq, mənbəni bloklamaq, MFA tələb etmək.
- **Tələ:** bütün hesabları kilidləmək işi dayandırır.
- **ATT&CK:** T1110.003

### Hadisə 3: Tapılmış fləşka (orta)
- **Həqiqət:** işçi dayanacaqda tapdığı fləşkanı taxıb, zərərli proqram bir kompüterə düşüb, ikinciyə keçməyə çalışır.
- **Dəlillər:** USB qoşulma logu, qeyri-adi proses ağacı, müntəzəm intervalla xaricə əlaqə (beaconing).
- **Zərərsiz siqnal:** İT işçisinin uzaqdan idarəetmə proqramı.
- **Yaxşı cavab:** cihazı şəbəkədən ayırmaq, amma **söndürməmək** (yaddaşdakı dəlil itir), ikinci cihazı yoxlamaq, sonra təmiz qurmaq.
- **Fiziki hissə:** masaya getmək, işçi ilə danışmaq, fləşkanı götürmək.
- **ATT&CK:** T1091, T1071

### Hadisə 4: Sayt açılmır (orta–yüksək)
- **Həqiqət:** şirkətin sifariş saytına DDoS. Eyni vaxtda kiçik, səssiz giriş cəhdi də var.
- **Zərərsiz ehtimal:** elə həmin gün endirim kampaniyası var, trafikin bir hissəsi real müştəridir.
- **Yaxşı cavab:** real müştəri ilə hücum trafikini ayırmaq, sürət limiti və qoruma xidməti, rəhbərliyə məlumat, digər siqnallara göz yummamaq.
- **Tələ:** hamını bloklamaq saytı hücumçunun əvəzinə bağlamaqdır; IP-ləri tək-tək bloklamaq çatmır.
- **ATT&CK:** T1498, T1499

### Hadisə 5: İçəridən sızma (yüksək)
- **Həqiqət:** müştəri bazası gecə bir işçinin hesabından şəxsi bulud yaddaşına köçürülür. Ssenari variantına görə ya işçi özü edir, ya hesabı oğurlanıb.
- **Dəlillər:** qeyri-adi saat, həcm, giriş yeri, qapı kartı logu (işçi binada idi, ya yox).
- **Yaxşı cavab:** girişi dayandırmaq, dəlili qorumaq, ittiham etmədən kadrlar və rəhbərliklə işləmək.
- **Tələ:** sübut tamamlanmadan işçini ittiham etmək.
- **ATT&CK:** T1567

### Hadisə 6: Ransomware (kritik)
- **Həqiqət:** hücumçu əvvəldən qalan girişlə daxil olub, serverdən-serverə keçib, ehtiyat nüsxələri silməyə çalışır, sonra faylları şifrələyir.
- **Giriş yolu əvvəlki növbələrdən asılıdır** (bölmə 8).
- **Yaxşı cavab:** yayılmanı seqment səviyyəsində kəsmək, ehtiyat nüsxəni ayırıb qorumaq, oğurlanmış admin hesabını bağlamaq, giriş nöqtəsini tapmaq, **yalnız bundan sonra** təmiz nüsxədən bərpa.
- **Tələ:** giriş yolunu bağlamadan bərpa etmək: şifrələmə yenidən başlayır. Ən son nüsxə də yoluxmuş ola bilər.
- **Rəhbər sualı:** "Pulu ödəyək?" Oyunçu riskləri izah edir: ödəmək faylların qayıdacağına zəmanət vermir.
- **ATT&CK:** T1021, T1490, T1486

### Final: sakit növbə
Bir çox kiçik tiket, aralarında bir həqiqi hücum. Növü əvvəlcədən deyilmir, təlimat səhifəsi göstərilmir.

## 8. Hadisələrin bağlanması

Dünya vəziyyəti növbədən-növbəyə keçir. Məsələn:
- Hadisə 1-də sessiyalar bağlanmayıbsa, hücumçu Hadisə 6-da həmin hesabla girir.
- Hadisə 2-də MFA tələb olunmayıbsa, giriş yolu sındırılmış hesabdır.
- Hadisə 3-də ikinci cihaz qaçırılıbsa, giriş yolu oradakı gizli proqramdır.
- Hadisə 4-də səssiz giriş cəhdi qaçırılıbsa, giriş yolu veb serverdir.
- Hamısı düzgün həll olunubsa, hücumçu yeni, daha çətin yol tapır (təchizatçı hesabı) və oyunçunun daha çox vaxtı olur.

Hadisə 6-nın hesabatı bu bağı göstərir: "Bu qapı 12 gün əvvəl açıq qalmışdı."

## 9. Səhv, məğlubiyyət və təkrar

- Səhv anında "yanlış" yazısı çıxmır. Nəticə dünyada görünür: yayılma, zənglər, dayanan iş, itən pul.
- Üç göstərici: **Şirkətin işi** (nə qədər işləyir), **Məlumat** (nə qədər sızıb/itib), **Etibar** (rəhbərlik və işçilər).
- Məğlubiyyət: göstəricilərdən biri sıfıra düşür və ya hücumçu məqsədinə çatır.
- Sonra **həmin hadisənin** əvvəlindən yenidən başlanır, bütün oyun yox. Əvvəlki növbəni də təkrar oynamaq olar.
- Təkrarda ssenari "seed" ilə dəyişir: adlar, IP-lər, saatlar, hədəf işçi, zərərsiz siqnallar. Məntiq eyni qalır, cavab əzbərlənmir.
- Vaxt: oyun saatı yalnız hadisələrdə işləyir. **Sakit rejim** (standart, oxuyanda və təlimat açıq olanda vaxt dayanır) və **Real rejim** (dayanmır).

## 10. Yekun hesabat (öyrənmənin əsas yeri)

Hər hadisədən sonra, qalib və ya məğlub:
1. **Əslində nə baş verdi:** hücumçunun vaxt xətti, yanında oyunçunun hərəkətləri
2. **Nəyi tutdun, nəyi qaçırdın:** hər qaçırılan dəlil üçün "bax, burada idi" keçidi
3. **Niyə belə edilir:** 3–4 sadə cümlə
4. **Real həyatda:** peşəkar bunu necə edir, oyunda nə sadələşdirilib
5. **Hadisənin mərhələləri:** aşkarlama → təhlil → təcrid → təmizləmə → bərpa → dərs çıxarma
6. **Öz sözünlə yaz:** "Nə baş verdi və niyə?" Mətn yadda saxlanır, sonra nümunə izah göstərilir. Avtomatik qiymət verilmir.

Bacarıq vərəqi: log oxuma, poçt təhlili, hesab təhlükəsizliyi, şəbəkə, kompüter təhlili, qərar vermə.

## 11. Texniki memarlıq

- `src/sim/`: saf TypeScript simulyasiya. React və Three.js-dən asılı deyil. Sabit addımlı saat, seed-li təsadüf.
- `src/scenarios/`: hər hadisə məlumat faylıdır (Zod sxemi). Yeni hadisə əlavə etmək üçün mühərriki dəyişmək lazım olmasın.
- `src/tools/`: 2D alətlər. `src/office/`: 3D səhnə. `src/content/`: təlimat, lüğət, dialoqlar (azərbaycanca).
- **Loglar gizli hadisə xəttindən yaranmalıdır**, əllə ayrıca yazılmamalıdır. Bir giriş SIEM-də, hesab idarəetməsində və şəbəkə xəritəsində eyni vaxt, istifadəçi və IP ilə görünür.
- Oyunçunun hərəkəti hücumu həqiqətən dəyişir: təcrid olunmuş cihazdan yayılma mümkün deyil.
- Hadisənin nəticəsi dünya vəziyyətindən hesablanır, konkret klik ardıcıllığından yox. Bir neçə düzgün yol qəbul olunur.

### Məcburi testlər
- Hər hadisə, ən azı 50 seed: lazım olan bütün dəlillər alətlərdə tapılır
- Hər hadisə: yaxşı oyunçu skripti qalib gəlir, heç nə etməyən uduzur, hər şeyi bloklayan uduzur
- Bütün alətlərdə eyni hadisənin məlumatları uyğundur
- Bölmə 8-dəki hər bağlantı işləyir
- Təlimat mətnində ssenarinin konkret cavabı (ad, IP, domen) yoxdur
- Bütün IP və domenlər icazəli diapazondadır
- Playwright: yeni oyun, Hadisə 1-in tam keçilməsi, səhifəni yeniləyəndə davam etmək

## 12. Mərhələlər

1. **Skelet:** layihə, simulyasiya mühərriki, seed, ssenari sxemi, testlər
2. **Ofis:** SOC otağı, açıq ofis, server otağı, hərəkət, monitora oturma, FPS yoxlaması
3. **İlk tam dövr:** hazırlıq + Hadisə 1, lazım olan alətlər, təlimat, lüğət, hesabat, yaddaş. *Burada oyun artıq oynanılır. README-ni yaz, işə salma əmrini istifadəçiyə bildir, dayanmadan davam et.*
4. **Hadisə 2 və 3:** EDR, hesab idarəetməsi, fiziki hərəkətlər
5. **Hadisə 4 və 5:** firewall, kart logları, rəhbər dialoqları
6. **Hadisə 6, bağlantılar, final**
7. **Cila:** səs (server uğultusu, telefon, klaviatura; kodla yaradılan və ya lisenziyası açıq), ayarlar, performans, mətnlərin yoxlanması

## 13. Dil və görünüş

- Bütün interfeys azərbaycanca, "ə, ı, ğ, ş, ç, ö, ü" düzgün göstərilən şriftlə. Real işdə ingiliscə olan terminlər (SIEM, log, phishing) ingiliscə qalır və lüğətdə izah olunur. Log sətirləri real həyatdakı kimi ingiliscədir.
- Cümlələr qısa və gündəlik dildə.
- Görünüş: inandırıcı, sakit müasir ofis. Yaşıl "haker" mətnləri, kəllə şəkilləri, neon yoxdur. Gərginliyi hadisə yaratsın.
- Mətn ən azı 14px, alətlər 1366×768 ekranda da rahat işləsin. Siçan həssaslığı və kamera yellənməsi ayarlardadır.

## 14. Hazır sayılma şərtləri

- `npm install` və `npm run dev` ilə Windows-da açılır
- Hazırlıqdan finala qədər ilişmədən keçilir
- Bütün testlər və production build keçir
- Alətləri heç görməmiş adam hazırlıqdan sonra Hadisə 1-i kömək sistemi ilə bitirə bilir
- Konsolda xəta yoxdur, xarici şəbəkə sorğusu yoxdur
