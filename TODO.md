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

## 🟡 Yapılıyor
- (yok)

## ⬜ Yapılacak
- ⬜ GitHub token'ı yenile — sohbette açık geçti `[muslu-MS-7C08#5e496d47 · 2026-07-27 15:44]`
- ⬜ Eski `v0.1.0` / `v0.1.1` release + tag'lerini sil — silme komutu güvenlik sınıflandırıcısı
  tarafından engellendi, elle yapılmalı: `git push origin --delete v0.1.0 v0.1.1` + GitHub
  arayüzünden release kayıtları `[muslu-MS-7C08#3f2f9919 · 2026-07-27 16:20]`
- ⬜ **4 GitHub secret'ını tanımla — acil** (keystore hazır: `~/.keys/cemd-secrets.txt`). Secret'lar tanımlı olmadığı için CI her
  koşuda **yeni bir debug anahtarı** üretiyor; imza her sürümde değiştiğinden telefonda güncelleme
  "ayrıştırma sorunu" verip başarısız oluyor, her seferinde kaldırıp kurmak gerekiyor. Sabit keystore
  bunu kalıcı çözer. Adımlar README'de `[muslu-MS-7C08#3f2f9919 · 2026-07-27 17:40]`
- ⬜ iOS `.ipa`'yı gerçek cihazda yan yükleyerek dene (CI derlemesi çalışıyor, cihaz testi yapılmadı) `[muslu-MS-7C08#3f2f9919 · 2026-07-27 17:00]`
- ⬜ GUI sürüm etiketi: `package.json` hâlâ `0.1.1`, "Hakkında" penceresi bunu gösteriyor — tarih-saat
  sürümü semver'a uymadığı için CI'da enjekte edilmiyor `[muslu-MS-7C08#3f2f9919 · 2026-07-27 17:00]`
