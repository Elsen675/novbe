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
- Yumşaq kölgə və lampa işığı oyun açılanda bir dəfə hesablanıb bir teksturaya yazılır (`src/office/materials.ts`): ekran effekti (SSAO) işlədilmir, zəif videokarta yük düşmür.
- Fiziki materiallar və əks olunma yalnız "Yüksək" keyfiyyətdədir; "Orta" eyni modelləri ucuz materialla göstərir.
- Ekran şəkilləri JPEG-dir (repo şişməsin); `?shots=1` olmadan köməkçi heç nə etmir.
