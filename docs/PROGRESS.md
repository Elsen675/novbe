# Gedişat

## Hazırdır
- Mərhələ 1: Vite/React/TS skeleti, `src/sim` mühərriki, seed, Zod ssenari sxemi, SIEM sorğusu, mühərrik testləri

- Mərhələ 2: 3D ofis (`src/office`): 15–30 draw call, ~29 min üçbucaq. Real Iris Xe-də FPS ölçülməyib, inkişaf mühitində videokart yoxdur

- Mərhələ 3: Hazırlıq və Hadisə 1, tiket/SIEM/poçt/hesab/xəritə/reputasiya/telefon/dəftər, təlimat, lüğət, hesabat, yaddaş, README, Playwright testi

- Mərhələ 4: Hadisə 2 və 3, EDR, fiziki hərəkətlər

- Mərhələ 5: Hadisə 4 və 5, firewall, kart logları, rəhbər dialoqları

- Mərhələ 6: Hadisə 6, qapı bağlantıları, final növbə, ehtiyat nüsxələr

- Mərhələ 7: səs, ayarlar, ekranların yoxlanması, hər növbə üçün brauzer testi (bütün alətlər açılır, konsol xətası və xarici sorğu yoxdur)

- Qrafika yeniləndi: teksturalar, pəncərədən gün işığı, yumşaq kölgələr, yeni mebel və insan modelləri, otaq bəzəkləri. 20–50 çəkim, ~180 min üçbucaq

## Qalıb
- Real Iris Xe noutbukda FPS ölçmək (Fasilə → "Kadr sayını (FPS) göstər", hədəf 45+)
- Windows-da `npm install` və `npm run dev` yoxlaması (bu mühit Linux-dur)

# Qrafika yeniləməsi (docs/QRAFIKA_SPEC.md)

- [x] Mərhələ 0: `npm run shots -- <ad>` və dəyişiklikdən əvvəlki 8 kadr (`docs/shots/evvel/`, Yüksək və Orta)
- [x] Mərhələ 1–6: SOC, işıq və materiallar, mebel və server otağı, insanlar, otaqların həyatı və son işləmə, cila
  - Yekun kadrlar: `docs/shots/son/`, əvvəlki hal: `docs/shots/evvel/`, ölçülər: `docs/shots/son/olculer.json`
  - Üçbucaq və çəkim hədləri `e2e/limits.spec.ts` ilə yoxlanır (Aşağı, Orta, Yüksək)
  - Bişirmə: `npm run art` (Blender yalnız bunun üçün lazımdır)

Qrafikadan qalan:
- Real Iris Xe noutbukda "Orta" rejimdə FPS (hədəf 45+) və ilk yüklənmə vaxtı (hədəf 6 saniyədən az). İnkişaf mühitində videokart yoxdur, ölçülməyib.
