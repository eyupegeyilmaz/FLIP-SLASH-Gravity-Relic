# FLIP & SLASH: Gravity Relic — Poki & CrazyGames Başvuru Paketi

> **Önemli Strateji Notu (Sözleşme / Münhasırlık):**
> Her iki portala da **aynı anda** başvurup teklifleri görmek en iyi hamledir; ancak **sözleşme imzalamadan önce** dikkat et:
> - **Poki (Standart Web-Exclusive):** Genellikle 5 yıl açık web münhasırlığı ister (onaylarsan CrazyGames'te yayınlayamazsın).
> - **CrazyGames:** Non-exclusive veya 2 aylık münhasırlık seçenekleri sunar.
> - Önce iki portaldan da dönüş/teklif al, sonra hangisini kabul edeceğine karar ver.

---

## 1. Hazır Yükleme Paketleri (`dist/`)

`npm run build:portals` komutu aşağıdaki 3 temiz paketi üretir (her biri **< 100 KB** sıkıştırılmış, sıfır harici istek, `index.html` kök dizinde):

| Dosya | Nerede Kullanılır | SDK / Reklam Durumu |
|---|---|---|
| `dist/flip-and-slash-poki.zip` | **Poki Developers Portal** | PokiSDK v2 (`gameLoadingFinished`, `gameplayStart/Stop`, `commercialBreak`, `rewardedBreak`, reklamda otomatik ses kısma) |
| `dist/flip-and-slash-crazygames-basic.zip` | **CrazyGames — Stage 1: Basic Launch** | Reklamsız! (Basic Launch kuralı gereği tüm reklam butonları gizli) |
| `dist/flip-and-slash-crazygames-full.zip` | **CrazyGames — Stage 2: Full Launch** | CrazyGames SDK v3 (Full Launch aşamasına geçince yüklenir; `happytime` ve ödüllü/ara reklam aktif) |

---

## 2. Poki Başvuru Adımları

1. Hesap aç / giriş yap: **https://developers.poki.com**
2. **Submit Game** ekranında `dist/flip-and-slash-poki.zip` dosyasını yükle.
3. Kapak görselleri olarak `assets/cover-landscape.png` (16:9) ve `assets/cover-square.png` (1:1) dosyalarını kullan.
4. **Poki Kontrol Listesi (Kodda Hazır):**
   - ✅ `https://game-cdn.poki.com/scripts/v2/poki-sdk.js` `<head>` içinde yüklü
   - ✅ `PokiSDK.init()` hata yakalamalı (AdBlock aktifse oyun asla kilitlenmez)
   - ✅ `PokiSDK.gameLoadingFinished()` yükleme bitince çağrılıyor
   - ✅ `gameplayStart()` yalnızca ilk oyuncu hamlesinde çağrılıyor; art arda tekrar edilmiyor
   - ✅ `gameplayStop()` ölüm, bölüm sonu ve menü açılışında çağrılıyor
   - ✅ Reklam süresince oyun duraklatılıyor ve ses otomatik kısılıyor
   - ✅ `localStorage` `try/catch` korumalı (Gizli sekmede çökmez)
   - ✅ Harici font/CDN/analitik isteği yok, üçüncü parti reklam yok, IAP yok
   - ✅ Varsayılan dil İngilizce (tarayıcı dili Türkçe ise otomatik Türkçe açılır)

---

## 3. CrazyGames Başvuru Adımları

1. Hesap aç / giriş yap: **https://developer.crazygames.com**
2. **Stage 1 — Basic Launch** için **`dist/flip-and-slash-crazygames-basic.zip`** dosyasını yükle.
   - *Dikkat:* Basic Launch'ta reklam kesinlikle yasaktır; bu yüzden `crazygames-full.zip` yerine önce `basic.zip` yüklenir.
3. Basic Launch (en az 7 gün ve ≥ 500 oynama) tamamlanıp **Full Launch** onayı gelince **`dist/flip-and-slash-crazygames-full.zip`** dosyasına güncelle.
4. **CrazyGames Kontrol Listesi (Kodda Hazır):**
   - ✅ Boyut: ~60 KB (limit: 50 MB ilk indirme / 250 MB toplam)
   - ✅ 60Hz / 144Hz tutarlı sabit zaman adımlı (fixed timestep + 4 substep) fizik
   - ✅ Masaüstü (`Click` / `Space` / `W` / `↑`) + mobil/tablet dokunmatik uyumlu
   - ✅ İngilizce varsayılan + tek tıkla Türkçe (`TR/EN`) geçişi
   - ✅ İlk 120 saniye ara reklam yok; tüm SDK çağrıları AdBlock güvenli

---

## 4. Kopyala-Yapıştır Portal Metinleri

### Title
`FLIP & SLASH: Gravity Relic`

### Short Tagline (EN)
`Flip an ancient blade, slice everything in half, dodge traps, and hit x50 on the Multiplier Tower!`

### Description (EN)
`One-touch physics arcade perfection! Flip your spinning relic blade through 20 handcrafted levels across Dawn Ruins, Volcanic Temples, Astral Sanctuaries, and Obsidian Zenith. Slice fruits, crystals, shields, and wooden pillars with the sharp edge to chain rising musical combos—or safely bounce off with the hilt! Master moving platforms, collapsing bridges, gravity-flip zones, and cheeky fake multiplier traps. Unlock 10 unique blades with distinct weight, spin speed, and trail effects. How high can you climb on the final Multiplier Tower?`

### Controls (EN)
- **Left Click / Tap / Space / W / ↑**: Flip blade upward & forward
- **R**: Instant restart
- **Armory Icon**: Switch or unlock 10 blades
- **TR / EN**: Switch language

### Suggested Tags / Categories
`Arcade`, `Physics`, `Skill`, `One-Button`, `Slicing`, `Hypercasual`, `Mobile Friendly`

### Kısa Açıklama (TR)
`Tek dokunuşlu fizik arcade oyunu! Antik bıçağını döndürerek 20 el yapımı bölümde meyve, kristal, kalkan ve ahşap sütunları dilimle; sap tarafıyla güvenle sek; yerçekimi tersine dönen bölgelerden ve sürpriz tuzaklardan sıyrılarak bölüm sonundaki çarpan kulesinde x50'yi yakala!`
