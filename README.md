# NÖVBƏ

Birinci şəxsdən 3D ofisdə keçən kiber təhlükəsizlik simulatoru. Sən "Xəzər Loqistika" adlı uydurma şirkətin təhlükəsizlik analitikisən: siqnalları araşdırırsan, hücumu yalançı həyəcandan ayırırsan və dayandırırsan.

Oyun tam lokal işləyir. Qurandan sonra internet lazım deyil. Hər şey simulyasiyadır: real hücum, skan və ya zərərli kod yoxdur.

## Windows-da quraşdırma (bir dəfə)

1. **Node.js qur.** <https://nodejs.org> saytına gir, "LTS" yazılan versiyanı yüklə və qur. Hər pəncərədə "Next" basmaq kifayətdir. Lazım olan versiya: 22.12 və ya daha yeni.
2. **Layihəni yüklə.** GitHub-da layihənin səhifəsində (yeni qrafika hələ əsas budağa birləşdirilməyibsə, əvvəlcə soldakı budaq siyahısından `claude/confident-cerf-40qc1w` seç) yaşıl **Code** düyməsini, sonra **Download ZIP**-i bas. ZIP-i məsələn `C:\novbe` qovluğuna aç. (Git işlədirsənsə: `git clone https://github.com/Elsen675/novbe.git`)
3. **Terminalı aç.** Fayl bələdçisində `package.json` olan qovluğa gir, yuxarıdakı ünvan sətrinə `cmd` yaz və Enter bas. Qara pəncərə açılacaq.
4. **Lazım olan hissələri qur.** Həmin pəncərədə yaz:

   ```
   npm install
   ```

   Bir-iki dəqiqə çəkə bilər.

## İşə salma (hər dəfə)

```
npm run dev
```

Brauzer özü açılacaq. Açılmasa, pəncərədə görünən ünvanı (adətən `http://localhost:5173`) Chrome və ya Edge-də aç. Dayandırmaq üçün qara pəncərədə `Ctrl + C` bas.

Daha sürətli versiya: `npm run build`, sonra `npm run preview`.

## İdarəetmə

| Düymə | Nə edir |
|---|---|
| `W A S D` | Yerimək (`Shift` ilə tez) |
| Siçan | Ətrafa baxmaq. Əvvəl ekrana klikləmək lazımdır |
| `E` | İstifadə etmək, danışmaq, masaya oturmaq |
| `T` | Təlimat qovluğu |
| `Esc` | Ekrandan çıxmaq, fasilə, ayarlar |

Gedişat brauzerin yaddaşında özü saxlanır. Brauzerin məlumatlarını silsən, o da silinir.

## Problem olsa

- **`npm` tanınmır:** Node.js-i qurandan sonra terminalı bağlayıb yenidən aç.
- **PowerShell "running scripts is disabled" yazır:** PowerShell yox, `cmd` pəncərəsi işlət.
- **Oyun ləng işləyir:** `Esc` → Ayarlar → Görüntü keyfiyyəti → "Aşağı". Noutbuku cərəyana qoş. Orada kadr sayını göstərmək də olar. "Orta" standartdır, "Yüksək" güclü videokart üçündür.
- **3D açılmır:** brauzerin ayarlarında "hardware acceleration" açıq olmalıdır. Açılmasa, oyun siyahı görünüşünə keçir və yenə oynanılır.

## Layihəni dəyişmək istəyənlər üçün

```
npm test          mühərrik və ssenari testləri
npm run build     tip yoxlaması və yığma
npm run e2e       brauzer testləri (bir dəfə: npx playwright install chromium)
npm run shots -- ad   8 yoxlama kadrını docs/shots/ad qovluğuna çəkir
npm run art       modelləri, teksturaları və işığı yenidən qurur (Python 3.13 və Blender paketi lazımdır)
```

Yeni hadisə əlavə etmək: `src/scenarios/` qovluğunda məlumat faylı yaz və `index.ts` siyahısına qoş. Mühərriki dəyişmək lazım deyil. Oyunun adı `src/config.ts` faylındadır.

Hazır modellər və işıq repodadır, oyunu oynamaq üçün `npm run art` lazım deyil. Qrafikanın necə qurulduğu `docs/DECISIONS.md`-də, faylların lisenziyaları `docs/ASSETS.md`-dədir.
