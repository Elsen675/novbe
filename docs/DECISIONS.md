# Qərarlar

- Simulyasiya addımı 10 oyun saniyəsidir. Bütün hadisələr növbənin əvvəlində seed ilə planlaşdırılır, sonradan təsadüf yoxdur.
- Yaddaşda dünyanın özü yox, seed + oyunçu hərəkətləri saxlanır; davam edəndə dünya yenidən oynadılır (`Sim.replay`).
- Loglar yalnız `Sim.fire()` içində, hadisə xəttindən yaranır. Hər log sətrində gizli `ev` (hansı hadisədən gəlib) var.
- Ssenarilər TypeScript faylındakı təmiz məlumatdır, işə düşəndə Zod ilə yoxlanır. Şərtlər sətir predikatlarıdır (`credsDead:{victim}`).
- Növbəni təhvil verəndə dünya növbənin sonuna qədər özü davam edir: açıq qalan qapıdan hücumçu istifadə edir, nəticə ondan sonra hesablanır.
- Məcburi məqsədlər qələbə üçündür, qalanları "yaxşı iş" kimi hesabatda görünür və bölmə 8-dəki qapıları bağlayır.
- 60 işçinin hamısının hesabı var; 36-sının ofisdə masası var, anbardarlar və sürücülər telefonla danışır.
- Playwright 1.63.0-a bərkidilib (inkişaf mühitindəki brauzerlə uyğundur).
- Server otağı "Tez keçid" siyahısında yoxdur: ora kartla açılan qapıdan piyada girilir.
- Səslər (server uğultusu, telefon, klaviatura, xəbərdarlıq) Web Audio ilə kodda yaranır, səs faylı yoxdur.
- Hesabatda oyunçunun heç görmədiyi işə "✓" yazılmır: məsələn, bərpa edilməyibsə, "bərpa pozulmayıb" məqsədi göstərilmir.
- Ekran şəkilləri JPEG-dir (repo şişməsin); `?shots=1` olmadan köməkçi heç nə etmir.

## Qrafika yeniləməsi (`docs/QRAFIKA_SPEC.md`)

- İşıq Blender Cycles ilə otaq-otaq bişirilir (`tools/art/rooms.py`) və HDR EXR kimi yüklənir. Divar, döşəmə və masa üstü öz lightmap-ını alır, əşya və insan otağın panoramasından və 1 m hündürlükdəki işıq planından işıqlanır.
- Otağın bütün əşyaları `InstancedMesh` yerinə bir həndəsəyə birləşir: 460 əşya otaq başına 1–7 çəkimdir. Hansı material olduğu təpədəki nömrədən bilinir, teksturalar bir massivdədir.
- Açıq ofis altı masa qrupuna bölünür: yaxındakı ətraflı, uzaqdakı yüngül nüsxə ilə çəkilir. Görünməyən otaq çəkilmir (`seen`, `layout.ts`).
- Uzaqdakı insan donmuş pozadır və adi mesh-dir. Skelet yalnız ən yaxın 4 (Orta) və ya 6 (Yüksək) nəfər üçün hesablanır.
- Günəş divara və döşəməyə bişirilib, amma stol və insanlar üçün bir real işıq da var. Kölgə xəritəsi hər kadrda yox, bir dəfə çəkilir, yalnız açıq ofisə təsir edir.
- Rəng xəritəsi `Neutral`dır. Eyni iki kadrda AgX ilə müqayisə edildi: AgX ağacın və divarın isti tonunu bozardır, kontrast azalır, hədəf isə "bir az isti tonlu" ofisdir.
- Hər otağın parlaqlığı ayrıcadır, kamera göz kimi yavaş uyğunlaşır.
- "Aşağı" rejimdə də eyni bişmiş işıq var. Günəş kölgəsi, xırda əşyalar, normal xəritəsi və animasiya söndürülür.
- `postprocessing` paketi three 0.188-i hələ rəsmi siyahısına salmayıb, ona görə `package.json`-da `overrides` var. Yoxlanıb, işləyir.
- HDRI və hazır mebel modelləri götürülmədi: mebel, tekstura və pəncərə mənzərəsi bu layihənin öz skriptləri ilə qurulur, lisenziya sualı qalmır.
