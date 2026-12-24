# TODO — cemd

Çok platformlu Markdown editörü — terminal + masaüstü (Electron) + Android (Capacitor).

> Durum: ✅ yapıldı · 🟡 yapılıyor · ⬜ yapılacak
> Oturum etiketi: `hostname#oturum-id · tarih-saat`
> Bu oturum: **muslu-MS-7C08#3f2f9919 · 2026-07-27 15:50**
> Kalıcı proje kuralları: [`CLAUDE.md`](CLAUDE.md) · Hafıza: [`memory/`](memory/MEMORY.md)

---

## ✅ Yapıldı
- ✅ Terminal editör (Go, canlı önizleme, bölünmüş/düzenle/önizleme) `[muslu-MS-7C08#5e496d47 · 2026-07-27 14:43]`
- ✅ Masaüstü GUI (Electron): canlı önizleme + mermaid diyagramları + animasyonlu SVG `[muslu-MS-7C08#5e496d47 · 2026-07-27 15:10]`
- ✅ Web renderer'ı taşınabilir yapma (kütüphaneler vendor'landı) `[muslu-MS-7C08#5e496d47 · 2026-07-27 15:15]`
- ✅ Android APK (Capacitor + Gradle) `[muslu-MS-7C08#5e496d47 · 2026-07-27 15:20]`
- ✅ `.md` çift-tık / sağ-tık ilişkilendirme (electron-builder fileAssociations) `[muslu-MS-7C08#5e496d47 · 2026-07-27 15:20]`
- ✅ GitHub Actions: terminal (Go matrix) + masaüstü + Android + CI `[muslu-MS-7C08#5e496d47 · 2026-07-27 15:26]`
- ✅ Tarih-saat sürümleme (YYYYMMDD.HHMMSS) `[muslu-MS-7C08#5e496d47 · 2026-07-27 15:26]`
- ✅ Sabit dosya adları + README doğrudan indirme linkleri (hep en son sürüm) `[muslu-MS-7C08#5e496d47 · 2026-07-27 15:44]`
- ✅ Temiz geçmiş (isim referansı yok, co-author yok), her adım ayrı commit `[muslu-MS-7C08#5e496d47 · 2026-07-27 15:26]`
- ✅ İlk timestamp sürümü yayınlandı: `20260727.152620` (tüm platformlar) `[muslu-MS-7C08#5e496d47 · 2026-07-27 15:30]`
- ✅ `CLAUDE.md` + `memory/` + `.claude/settings.json` (oturum devamlılığı, token disiplini) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 15:50]`

- ✅ Uygulama ikonu (`gui/assets/icon.svg` → Electron + Android + iOS + favicon) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 16:20]`
- ✅ Android imzalı APK + AAB desteği (keystore secret'ı varsa release, yoksa debug) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 16:20]`
- ✅ iOS hedefi — `ios-release` iş akışı, imzasız `.ipa` `[muslu-MS-7C08#3f2f9919 · 2026-07-27 16:20]`

- ✅ Terminal: satır senkronlu bölünmüş görünüm (blok bazlı render + eşleme tablosu + testler) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 17:05]`
- ✅ GUI: satır senkronlu kaydırma (ayna katmanla ölçüm; Electron'da iki yönde 0 px sapma ölçüldü) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 17:15]`
- ✅ Bağlantı tanımlarının blok bazlı render'da korunması (Go + JS) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 17:17]`

- ✅ Örnek dosyalar (md, mermaid, .mmd, animasyonlu SVG) — kurulumla gelir + araç çubuğu listesi `[muslu-MS-7C08#3f2f9919 · 2026-07-27 17:30]`
- ✅ Ham HTML/SVG bloklarının boş satırda parçalanması düzeltildi (Go + JS, testli) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 17:30]`
- ✅ Sürüm `20260727.172621` yayınlandı — 4 iş akışı yeşil, 15 dosya; APK telefona aktarıldı `[muslu-MS-7C08#3f2f9919 · 2026-07-27 17:35]`

- ✅ GUI editör işlevleri: geri/ileri al, satır işlemleri, liste devamı, biçim kısayolları, F1 paneli `[muslu-MS-7C08#3f2f9919 · 2026-07-27 18:00]`
- ✅ GUI arama/değiştirme çubuğu (sayaç, harf duyarlılığı, tümünü değiştir) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 18:10]`
- ✅ GUI: HTML dışa aktarma, yazdırma/PDF, taslak kurtarma, son dosyalar, sürükle-bırak, kapanış koruması `[muslu-MS-7C08#3f2f9919 · 2026-07-27 18:25]`
- ✅ Android imza anahtarı üretildi (~/.keys/cemd.keystore) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 17:38]`

- ✅ Terminal: geri/ileri al, arama (Ctrl+F/N/P), satır işlemleri, liste devamı, aç/farklı kaydet istemi `[muslu-MS-7C08#3f2f9919 · 2026-07-27 18:50]`
- ✅ Sürüm `20260727.180029` yayınlandı — 4 iş akışı yeşil, APK telefona aktarıldı `[muslu-MS-7C08#3f2f9919 · 2026-07-27 18:05]`
- ✅ Sürüm etiketi paketlere işleniyor: GUI "Hakkında" penceresi, F1 paneli ve Android versionName
  artık gerçek etiketi gösteriyor (CI `version.json` + gradle enjeksiyonu) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 18:15]`
- ✅ 4 Android secret'ı `gh` ile tanımlandı; imzalı yol doğrulandı: `20260727.182942` sürümünde
  `cemd.aab` üretildi ve APK sertifikası `CN=cemd` (artık "Android Debug" değil) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 18:35]`
- ✅ Eski `v0.1.0` / `v0.1.1` tag + release'leri silindi (kullanıcı tarafından; doğrulandı: uzakta
  yalnız 4 tarih-saat etiketi kaldı) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 18:25]`
- ✅ GUI: açık dosya diskte değişince kendiliğinden yenilenir (kaydedilmemiş değişiklik varsa sorar) `[the-muslu#278d0013 · 2026-12-07 13:32]`
- ✅ `.deb`: kurulumda `chrome-sandbox` izni 4755 (Ubuntu 24.04'te cemd sessizce kapanıyordu); sonraki sürümle yayına çıkar `[the-muslu#3083e6a8 · 2026-12-24 18:27]`
- ✅ Sürüm `20261224.183124` yayınlandı: `.deb` sandbox düzeltmesi yayındaki pakette doğrulandı; iOS hariç tüm platformlar `[the-muslu#3083e6a8 · 2026-12-24 18:49]`

## 🟡 Yapılıyor
- (yok)

## ⬜ Yapılacak

> Durum 2026-07-27 18:35'te doğrulandı. Kalan tek madde cihazda yapılacak bir test.

- ⬜ iOS `.ipa`'yı gerçek cihazda yan yükleyerek dene — CI derlemesi dört sürümdür yeşil,
  cihaz testi yapılmadı `[muslu-MS-7C08#3f2f9919 · 2026-07-27 17:00]`
- ⬜ `20261224.183124` için iOS `.ipa` eksik (GitHub macOS runner'ı ayıramadı, kod hatası değil; README `.ipa` bağlantısı 404).
  Beklenen: kullanıcı https://github.com/cememir/cemd/actions/runs/51615401083 sayfasında "Re-run failed jobs" desin `[the-muslu#3083e6a8 · 2026-12-24 18:49]`
