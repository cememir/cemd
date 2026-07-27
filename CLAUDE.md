# cemd — Proje Kılavuzu

> Global kurallar `~/.claude/CLAUDE.md`'de. Burada **sadece bu projeye özel** olanlar var.
> Dinamik durum / açık işler: [`TODO.md`](TODO.md) · Hafıza: [`memory/`](memory/MEMORY.md)

---

## Proje nedir

**cemd** — çok platformlu Markdown editörü. Tek depo, **üç ayrı ürün**, ortak marka:

| Ürün | Teknoloji | Kaynak | Çıktı |
|---|---|---|---|
| Terminal (CLI) | Go + Bubble Tea + Glamour | `main.go` (tek dosya) | statik binary, 6 platform |
| Masaüstü GUI | Electron | `gui/` | AppImage, deb, exe, dmg |
| Android | Capacitor (aynı web çekirdeği) | `gui/renderer/` | `cemd.apk` |

GUI ve Android **aynı web çekirdeğini** (`gui/renderer/`) paylaşır; Electron ve Capacitor sadece
kabuktur. Terminal sürümü tamamen bağımsızdır (Go), ortak kod yoktur.

## Dizin haritası

```
main.go                    # terminal editör — TAMAMI burada (model/Update/View, bubbletea)
gui/main.js                # Electron ana süreç: pencere, menü, IPC, dosya ilişkilendirme
gui/preload.js             # contextBridge köprüsü (window.cemd)
gui/renderer/              # ORTAK ÇEKİRDEK — Electron + Android + web aynısını kullanır
  index.html, style.css, app.js
  vendor/                  # marked, purify, mermaid — VENDOR'LU, CDN YOK
gui/assets/                # ikon kaynağı: icon.svg → icon.png (1024) + splash.png (2732)
gui/capacitor.config.json  # webDir: "renderer"
.github/workflows/         # release (Go) · gui-release (Electron) · android-release · ios-release · ci
```

## Sürümleme ve yayın

- Sürüm etiketi = **tarih-saat**: `YYYYMMDD.HHMMSS` (ör. `20260727.152620`). SemVer kullanılmıyor.
- Tek bir tag push'u **dört workflow'u birden** tetikler (`on: push: tags: ["[0-9]*"]`):
  `release.yml` (Go, 6 platform) + `gui-release.yml` (Electron, 3 OS) + `android-release.yml`
  (APK/AAB) + `ios-release.yml` (imzasız IPA).
- Yayın komutu:
  ```bash
  TAG=$(date +%Y%m%d.%H%M%S); git tag "$TAG" && git push origin "$TAG"
  ```
- Go sürümü **ldflags ile enjekte edilir**: `-X main.version=$TAG` → `main.go`'daki `var version`.
  `main.go`'da sürüm numarası hardcode **etme**.
- GUI sürümü `gui/package.json`'dan **okunmaz** (tarih-saat etiketi semver değil): CI paketlemeden
  önce `gui/version.json` yazar, `main.js` → `sürüm()` onu okur (yoksa "geliştirme" der).
  Android'de `versionName`/`versionCode` gradle'a CI adımında enjekte edilir.
  `package.json`'daki `0.1.1` yalnız electron-builder'ın semver zorunluluğunu karşılar, gösterilmez.

### Sabit çıktı adları (README'deki `releases/latest/download/...` linkleri buna bağlı)

`cemd_win_setup.exe` · `cemd_win_portable.exe` · `cemd_mac.dmg` · `cemd_mac.zip` ·
`cemd_linux.AppImage` · `cemd_linux.deb` · `cemd.apk` · `cemd.aab` · `cemd_ios_unsigned.ipa` ·
`cemd_{linux,darwin,windows}_{amd64,arm64}.{tar.gz,zip}`

> Bu adlar `gui/package.json` → `build.artifactName` / `nsis.artifactName` / `portable.artifactName`
> ve `release.yml`'deki `build()` fonksiyonunda üretilir. **Ad değiştirirsen README tablosunu da
> güncelle**, yoksa doğrudan indirme linkleri kırılır.

## Derleme

```bash
go build -o cemd . && go vet ./...     # terminal
cd gui && npm install && npm start     # GUI geliştirme
cd gui && npm run dist                 # bu platform için paket
cd gui && npx cap add android && npx cap sync android && cd android && ./gradlew assembleDebug
```

## İkon zinciri

Tek kaynak: **`gui/assets/icon.svg`**. Türevler ondan üretilir, elle çizilmez:

- `gui/assets/icon.png` (1024×1024) — Electron pencere ikonu + electron-builder (`linux/win/mac.icon`)
- `gui/assets/splash.png` (2732×2732) — mobil açılış ekranı
- `gui/renderer/icon.png` — web/Android favicon (`renderer/` dışına referans verilemez, kopya zorunlu)
- Android/iOS mipmap'leri **CI'da** `capacitor-assets generate` ile üretilir (repoda tutulmaz)

```bash
cd gui/assets && convert -background none icon.svg -resize 1024x1024 icon.png && cp icon.png ../renderer/icon.png
```

> Gradyanlı üretimde ImageMagick'in SVG delegesi `linearGradient`'i düz renge çeviriyor; gradyan
> gerekiyorsa `-sparse-color barycentric` ile arka planı ayrı üretip glif'i üstüne bindir.
> `-rotate 45` + crop yöntemi köşeleri kırpar — kullanma.

## GUI'yi test etme

Renderer'ın birim testi yok; doğrulama **gerçek Electron oturumunda** yapılır — ekranı meşgul
etmeden, `xvfb-run` altında:

```bash
cd gui && timeout 120 xvfb-run -a npx --no-install electron /yol/test.js
```

`test.js` bir `BrowserWindow` açar (`show: false`), `renderer/index.html` yükler ve
`webContents.executeJavaScript(...)` ile sayfadaki gerçek fonksiyonları çağırıp sonucu yazdırır.
Ölçüm gerektiren şeyler (kaydırma hizası, blok sayısı, sanitizasyondan geçen SVG etiketleri)
ancak böyle doğrulanabiliyor. Bu yöntemle yakalanan gerçek hatalar: SVG bloklarının boş satırda
parçalanması, `mpath` etiketinin sanitizasyonda düşmesi.

> Testte döngü içinde kaydırma senkronu ölçüyorsan her adımda `requestAnimationFrame`'i bekle —
> senkron JS döngüsünde rAF hiç çalışmaz, geri besleme koruması açık kalır ve ölçüm yanıltır.

Go tarafında saf fonksiyonlar (`splitBlocks`, `nextMarker`, `findFrom`, satır işlemleri)
`main_test.go` ile test edilir: `go test ./...`.

## Android imzalama

CI, `ANDROID_KEYSTORE_BASE64` secret'ı **tanımlıysa** imzalı APK + AAB üretir (`assembleRelease
bundleRelease`), tanımlı değilse debug APK'ya düşer. `signingConfigs` bloğu, Capacitor'ın ürettiği
`android/app/build.gradle`'a CI adımında **eklenir** (repoda android/ dizini tutulmuyor).
Gerekli secret'lar README'de.

## Kod kuralları (bu projeye özel)

1. **Kullanıcıya görünen tüm metin Türkçe** — menüler, durum çubuğu, hata mesajları, yardım ekranı.
   Kod, değişken adları ve yorumlar da Türkçe yorumlu; teknik terimler çevrilmez.
2. **`gui/renderer/vendor/` — CDN yasak.** marked / DOMPurify / mermaid dosya olarak gömülü;
   Android APK ve çevrimdışı kullanım için zorunlu. Yeni kütüphane = vendor'a kopyala.
3. **XSS**: render edilen HTML her zaman DOMPurify'dan geçer (`gui/renderer/app.js`).
4. **Electron güvenliği**: `contextIsolation: true`, `nodeIntegration: false`. Renderer'a Node API
   sızdırma — her yeni yetenek `preload.js`'te `contextBridge` üzerinden açılır.
5. Terminal sürümü **tek dosya** (`main.go`) — büyümedikçe paketlere bölme.
6. Go bağımlılığı ekleme konusunda cimri ol; tek statik binary + `CGO_ENABLED=0` korunmalı.

## Git akışı

- **Commit mesajları Türkçe**, Conventional Commits öneki ile: `feat(gui):`, `fix:`, `ci:`, `docs:`, `chore:`.
- **Geçmiş temiz tutulur**: commit mesajlarında ve kod içinde asistan/araç referansı yok,
  **`Co-Authored-By` satırı eklenmez** (global kuralın bu projedeki istisnası).
- Her mantıksal adım ayrı commit. `main` üzerinde çalışılıyor.

## Global CLAUDE.md'den sapmalar

- Bu proje **Go + JS**; global dokümandaki FastAPI / PostgreSQL / MongoDB / Valkey / cache-aside /
  Server-Timing / Pydantic kuralları **burada geçerli değil** — uygulanacak veritabanı veya API yok.
- Geçerli olmaya devam edenler: Docker yasağı, `nala`, secret'ları commit etmeme, Türkçe iletişim,
  memory & token disiplini.
- `.env` yok — proje tamamen yerel çalışır, credential kullanmaz. Tek secret: GitHub token
  (Actions'ın kendi `GITHUB_TOKEN`'ı; depoya bir şey yazılmaz).
