# NÖVBƏ: qrafika yeniləməsi (tam spesifikasiya)

Bu fayl Claude Code üçündür. Məqsəd oyunun yalnız 3D görünüşünü "kodla yığılmış fiqurlar" səviyyəsindən inandırıcı ofis simulyatoru səviyyəsinə qaldırmaqdır. Oyun məntiqi, ssenarilər və 2D alətlər olduğu kimi qalır.

**Bu sənəd `docs/NOVBE_SPEC.md` ilə ziddiyyət təşkil edən yerdə üstündür.** Orada bölmə 3-dəki "Modelləri kodla, sadə həndəsə ilə qur (low-poly)" qaydası və 150 draw call / 200 min üçbucaq limiti ləğv olunur. Yeni limitlər bölmə 6-dadır.

## 0. İş qaydası

1. **Əvvəlcə budağı yoxla.** Oyunun kodu `claude/confident-cerf-40qc1w` budağındadır, `main`-də yalnız ilk spesifikasiya var. İşə həmin budağın son vəziyyətindən başla. Oyunu sıfırdan qurma.
2. Bölmə 7-dəki mərhələlərlə ardıcıl get. Hər mərhələnin sonunda typecheck, test, build və e2e keçməlidir, sonra commit və push et.
3. **Kor işləmə.** Hər mərhələdə bölmə 5-dəki ekran şəkillərini çək, faylı açıb özün bax, bölmə 5-dəki suallara yazılı cavab ver. Cavab "yox"dursa, mərhələ bitməyib.
4. Kiçik qərarları özün ver, `docs/DECISIONS.md`-ə bir sətir yaz. `docs/PROGRESS.md`-i yenilə. Sual yalnız pul və ya geri qaytarılmayan iş üçündür.
5. Uğursuz testi silmə. Yalnız köhnə üçbucaq/draw call limitini yoxlayan testi bölmə 6-dakı rəqəmlərə uyğunlaşdır.

## 1. İndiki vəziyyət və əsl səbəblər

| Görünən problem | Səbəb | Harada |
|---|---|---|
| İnsanlar oyuncaq kimidir | Kürə baş, kapsul qol-ayaq, nöqtə göz, animasiya yoxdur | `Office.tsx` `People`, `models.ts` `BODY` |
| Əşyalar plastik görünür | Hər şey qutu və silindrdən yığılıb, normal/roughness xəritəsi yoxdur | `models.ts`, `materials.ts` |
| İşıq yastıdır | Güclü `hemisphereLight` hər yeri eyni işıqlandırır, divarlardan qayıdan işıq yoxdur | `Office.tsx` `Scene` |
| Künclərdə dərinlik azdır | Kölgə yalnız yuxarıdan baxan 24 piksel/metr teksturadır | `materials.ts` `bake` |
| Standart rejim daha zəifdir | "Orta" Lambert işlədir, əks olunma yalnız "Yüksək"dədir, standart isə "Orta"dır | `materials.ts`, `save.ts` |
| Otaqlar boşdur | Divarlar tək rəngdir, xırda əşya azdır | `layout.ts` |

Yəni problem parametr tənzimləməsi deyil. Üç şey dəyişməlidir: **modellər, materiallar, işıq**.

## 2. Hədəf görünüş

Səhər günəşi düşən, real istifadə olunan müasir ofis. Fotoya yaxın, sakit, bir az isti tonlu.

- Pəncərədən düşən işıq zolağı, onun döşəmədən divara və tavana qayıtması
- Masanın altında, stulun ayağında, divar küncündə yumşaq tünd keçid
- Xalçada tük, masada ağac məsaməsi, metalda parıltı, şüşədə zəif əks
- İnsanlar normal bədən quruluşunda, nəfəs alır, arabir tərpənir
- Hər otağın öz işığı: SOC tünd və ekran işıqlı, server otağı soyuq, rəhbər otağı isti

Olmasın: neon, kiberpank, həddindən artıq bloom, güclü bulanıqlıq, filmdənə, tünd və görünməyən künclər.

## 3. Mənbələr (yoxlanılıb)

Kodla model yığmaq əvəzinə bunlardan istifadə et. Aşağıdakılar Claude Code bulud mühitinə bənzər mühitdə yoxlanılıb: npm, PyPI və GitHub açıq idi, `polyhaven.com`, `ambientcg.com`, `quaternius.com`, `download.blender.org` isə bağlı.

| Nə | Haradan | Lisenziya | Qeyd |
|---|---|---|---|
| **İnsanlar** | `github.com/microsoft/Microsoft-Rocketbox` | MIT | Rigli real insanlar. `Business_*`, `Male_Adult_*`, `Female_Adult_*`. FBX + TGA |
| **Animasiyalar** | Eyni repo, `Assets/Animations/all_animations_max_motextr_static` | MIT | `*_sit_chair_idle_*`, `*_idle_neutral_*`, `*_idle_breathe_*` |
| **Blender** | `pip install bpy` | GPL (yalnız alət) | Python versiyası paketə uyğun olmalıdır (bpy 5.3.1 = Python 3.13). Cycles CPU ilə bişirmə işləyir |
| **HDRI** | npm `@pmndrs/assets` (`hdri/lobby`, `apartment`, `city` və s.) | CC0 | Əks olunma və pəncərə mənzərəsi üçün |
| **Mebel nümunələri** | `github.com/KhronosGroup/glTF-Sample-Assets` | Modelə görə fərqli, hər birinin `LICENSE.md`-ni oxu | Məsələn `SheenChair` CC0, `GlamVelvetSofa` CC-BY 4.0 |
| **Sıxma** | npm `@gltf-transform/cli` | MIT | Meshopt, WebP/KTX2 |

Qaydalar:
- Rocketbox reposu çox böyükdür. `git clone --filter=blob:none --no-checkout --depth 1` ilə al, sonra yalnız lazım olan faylları `git show HEAD:yol` ilə çıxart.
- Yalnız CC0, MIT, CC-BY. Hər faylın adı, mənbəyi, müəllifi və lisenziyası `docs/ASSETS.md`-ə yazılsın. CC-BY və MIT üçün oyunun menyusunda "Müəlliflər" ekranı olsun.
- Uyğun model tapılmayan əşyanı (monitor, klaviatura, server rəfi, ofis stulu, masa) **Blender-də Python ilə** qur: bevel, düzgün proporsiya, ayrı material zonaları, UV. Three.js-də qutu yığmağa qayıtma.
- Bağlı saytı başqa yolla keçməyə çalışma. Ehtiyac olsa, `PROGRESS.md`-də yaz.
- Real şirkət loqosu olan model işlətmə.
- Oyun yenə tam lokal işləyir: bütün fayllar repodadır, xarici sorğu yoxdur.

## 4. Texniki həll

### 4.1 Model boru kəməri
- `tools/art/` qovluğunda Python skriptləri: xam mənbə → Blender → `public/models/*.glb`. Bir əmrlə təkrarlansın: `npm run art`.
- Xam FBX/TGA fayllarını repoya qoyma, yalnız hazır GLB və teksturaları qoy. `public/` cəmi **60 MB-dan az**.
- Oyunu işə salmaq üçün Python və Blender tələb olunmasın.
- Yükləmə `useGLTF` ilə, dekoder faylları lokal. Yüklənmə ekranı real faizi göstərsin.

### 4.2 İşıq: əvvəlcədən bişirilmiş
Hədəf noutbukda ayrıca videokart yoxdur, ona görə keyfiyyəti real vaxtda yox, **əvvəlcədən** qazan.

- Ofisin həndəsəsini `src/office/layout.ts`-dən JSON kimi çıxart, Blender-də eyni ölçülərlə qur. Koordinat mənbəyi bir yerdə qalsın, iki yerdə əl ilə saxlanmasın.
- Cycles ilə günəş, səma, tavan lampaları və işığın qayıtmasını hesabla, otaq-otaq **lightmap** kimi yaz (ikinci UV kanalı, HDR məlumat itməsin). Səs-küyü denoise et, UV adaları arasında boşluq qoy ki, işıq sızmasın.
- Lightmap: döşəmə, divar, tavan, böyük tərpənməyən mebel.
- Təkrarlanan əşyalar (stul, monitor, masa) InstancedMesh qalır: hər model üçün bir dəfə bişirilmiş AO xəritəsi, üstünə otağın ümumi işığı. Döşəmədə onların kölgəsi lightmap-dan gəlir.
- Real vaxtda ən çoxu 1 kölgə salan işıq, yalnız tərpənən obyektlər üçün.
- Lightmap gələndən sonra güclü `hemisphereLight`-ı və köhnə `bake()` şeyderini sil. İkiqat kölgə olmasın.
- Hər otağın öz əks olunma xəritəsi olsun (oyun açılanda bir dəfə çəkilən cube map və ya bişirilmiş), HDRI ehtiyat variantdır.

### 4.3 Materiallar
- Bütün keyfiyyət rejimlərində `MeshStandardMaterial`. Lambert yalnız "Aşağı"da.
- Hər əsas səthdə rəng + normal + roughness: xalça, ağac, boyalı divar, asma tavan, plastik, parça, fırçalanmış metal. Teksturaları Blender-in prosedur materiallarından 1024–2048 ölçüdə bişir, təkrarı gözə dəyməsin.
- Böyük səthlərdə ikinci, iri miqyaslı zəif ləkə qatı: hər yer eyni təmizlikdə görünməsin.
- Şüşə: şəffaflıq + əks olunma. `transmission` işlətmə, bahadır.
- Tonemapping: AgX və Neutral-ı eyni kadrda müqayisə et, yaxşısını saxla, səbəbini yaz.

### 4.4 İnsanlar
- Ən azı 10 fərqli Rocketbox insanı, qadın və kişi, ofis geyimində. Cins, saç və yaş işçinin adına və roluna uyğun gəlsin. Hər işçi hər yükləmədə eyni görünsün (`hashSeed(p.id)`).
- Oturan işçilər: `sit_chair_idle` animasiyaları, hərəsi fərqli vaxtdan başlayır. Ayaq döşəməyə dəyir, bədən stula girmir, əllər masanın üstündə və ya dizdədir.
- `tension(sim)` artanda işçilərin ayağa qalxması saxlanır, ayaqda `idle_neutral` və `idle_nervous`.
- Uzaqdakı insanlar sadələşdirilmiş, donmuş pozada InstancedMesh olur. Oyunçuya ən yaxın 6 nəfər tam animasiyalıdır.
- Danışanda işçi başını oyunçuya çevirir.
- Dialoqda başqa cür görünmə: eyni model, eyni geyim.

### 4.5 Otaqların həyatı
- **SOC:** divar xəritəsi və monitorlar həqiqi işıq mənbəyi kimi görünür, kağızlar, qulaqlıq, stikerlər, kabel
- **Açıq ofis:** hər masa bir az fərqlidir: fincan, çanta, qovluq, şəxsi əşya. Jalüz, kondisioner barmaqlığı, rozetka, yanğın siqnalizasiyası, çıxış işarəsi
- **Server otağı:** qabaq panelli rəflər, kabel dəstələri, soyuq işıq, qaldırılmış döşəmə, yanan LED-lər
- **Rəhbər otağı:** ağac panel, xalça, kitab rəfi, isti lampa
- **Pəncərə:** arxasında bulanıq şəhər mənzərəsi, düz rəng yox
- Yerləşmə `seed` ilə, sabit. Əşya keçidi və istifadə nöqtəsini bağlamasın.

### 4.6 Son işləmə
- "Yüksək": yarım ölçülü ambient occlusion (`n8ao`), SMAA, çox zəif bloom (yalnız lampa və ekran), yüngül rəng tənzimi.
- "Orta": yalnız SMAA və ya MSAA + rəng tənzimi. Dərinlik onsuz da lightmap-dan gəlir.
- "Aşağı": son işləmə yoxdur.
- Motion blur, dərinlik bulanıqlığı, xromatik aberrasiya yoxdur.

### 4.7 Toxunulmazlar
- `src/sim`, `src/scenarios`, `src/tools`, `src/content` dəyişmir.
- `layout.ts`-dəki divar, qapı, toqquşma və istifadə nöqtələrinin yeri dəyişmir.
- Vəziyyət göstəriciləri (yoluxmuş ekran, divar xəritəsi, server LED-ləri, telefon) aydın oxunur, rəngdən əlavə ikon qalır.
- WebGL olmayan ehtiyat görünüş, yaddaş formatı və "Fasilə" ayarları işləyir.

## 5. Vizual yoxlama (məcburi)

`npm run shots` əmri yaz: Playwright oyunu sabit seed ilə açır və bu 8 kadrı 1920×1080, "Yüksək" və "Orta" rejimdə `docs/shots/<mərhələ>/` qovluğuna çəkir. Kamera yerini təyin etmək üçün yalnız `?shots=1` ilə açılan köməkçi olsun.

1. SOC, girişdən masaya baxış
2. SOC masası, oturan oyunçunun gözündən
3. Açıq ofis, uzununa ümumi görünüş
4. Oturan işçiyə 1,5 metrdən baxış
5. Pəncərə və döşəmədəki gün işığı
6. Dəhliz
7. Server otağı
8. Rəhbər otağı

**Mərhələ 0-da dəyişiklikdən əvvəlki 8 kadrı çək.** Sonra hər mərhələdə yanaşı bax və cavab ver:

- Bir baxışda bunun nə olduğu bilinir? Oyuncaq kimi görünən əşya varmı?
- Havada duran, bir-birinə girən, ölçüsü səhv olan nəsə varmı?
- İşıq haradan gəldiyi aydındır? Künc və masa altı yumşaq tündləşir?
- Yastı, tək rəngli böyük səth qalıb?
- Tekstura təkrarı, işıq sızması, ləkə, titrəmə varmı?
- İnsanın üzü, əli, oturuşu təbiidir?
- Əvvəlki kadrdan **aydın şəkildə** yaxşıdır? Fərqi izah etmək lazım gəlirsə, kifayət deyil.

Ən zəif 3 şeyi yaz, düzəlt, yenidən çək. Hər mərhələdə bu dövrü ən azı 2 dəfə et.

Bu mühitdə videokart yoxdur: şəkillər görünüşü yoxlayır, FPS-i yox. FPS ölçdüyünü iddia etmə.

## 6. Performans

Hədəf cihaz: Windows, i7-1255U, 16 GB RAM, Intel Iris Xe. 1080p, "Orta" rejimdə 45+ FPS.

| | Aşağı | Orta (standart) | Yüksək |
|---|---|---|---|
| Üçbucaq | 200 min | 450 min | 800 min |
| Draw call | 100 | 180 | 250 |
| Tekstura yaddaşı | 150 MB | 350 MB | 600 MB |
| Animasiyalı insan | 0 | 4 | 6 |

- Bunlar başlanğıc hədlərdir. Real noutbukda ölçü gələndən sonra dəqiqləşdir.
- Görünməyən otaqları render etmə (divar arxası).
- Mövcud `PerformanceMonitor` ilə ölçü azaltma qalır.
- "Orta" standart rejimdir və **yaxşı görünməlidir**: lightmap, PBR material və əks olunma orada da var.
- İlk yüklənmə lokalda 6 saniyədən az.

## 7. Mərhələlər

0. **Başlanğıc:** düzgün budaq, bütün testlər keçir, `npm run shots`, "əvvəl" kadrları
1. **Sınaq kəsiyi:** yalnız SOC otağı son keyfiyyətdə: modellər, material, lightmap, 1 insan. *Üsul burada sübut olunur. Kadr 1 və 2 "əvvəl"dən aydın yaxşı deyilsə, irəli getmə, üsulu düzəlt.* Sonra push et və istifadəçiyə qısa yaz: hansı budaq, necə açmaq, FPS-i harada görmək. Cavab gözləmədən davam et.
2. **İşıq və materiallar:** bütün mərtəbə
3. **Mebel və avadanlıq:** bütün modellər, server otağı
4. **İnsanlar:** modellər, animasiya, gərginlik vəziyyəti
5. **Otaqların həyatı və son işləmə**
6. **Cila:** keyfiyyət rejimləri, yüklənmə ekranı, "Müəlliflər", `ASSETS.md`, README

## 8. Hazır sayılma şərtləri

- 8 kadrın hamısı bölmə 5-in suallarından keçir, "əvvəl/sonra" cütləri `docs/shots/` içindədir
- `models.ts`-dəki köhnə insan hissələri və istifadə olunmayan köhnə modellər silinib
- Bütün testlər, e2e və production build keçir, konsol xətası və xarici sorğu yoxdur
- Bölmə 6-dakı üçbucaq və draw call hədləri testlə yoxlanılır
- Hazırlıqdan finala qədər oyun əvvəlki kimi keçilir
- `docs/ASSETS.md` hər xarici faylın lisenziyasını göstərir
- Yekunda istifadəçiyə yaz: nə dəyişdi, hansı budaqda, real noutbukda nəyi ölçməlidir
