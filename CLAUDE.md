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
gui/capacitor.config.json  # webDir: "renderer"
.github/workflows/         # release (Go) · gui-release (Electron) · android-release · ci
```

## Sürümleme ve yayın

- Sürüm etiketi = **tarih-saat**: `YYYYMMDD.HHMMSS` (ör. `20260727.152620`). SemVer kullanılmıyor.
- Tek bir tag push'u **üç workflow'u birden** tetikler (`on: push: tags: ["[0-9]*"]`):
  `release.yml` (Go, 6 platform) + `gui-release.yml` (Electron, 3 OS) + `android-release.yml` (APK).
- Yayın komutu:
  ```bash
  TAG=$(date +%Y%m%d.%H%M%S); git tag "$TAG" && git push origin "$TAG"
  ```
- Go sürümü **ldflags ile enjekte edilir**: `-X main.version=$TAG` → `main.go`'daki `var version`.
  `main.go`'da sürüm numarası hardcode **etme**.

### Sabit çıktı adları (README'deki `releases/latest/download/...` linkleri buna bağlı)

`cemd_win_setup.exe` · `cemd_win_portable.exe` · `cemd_mac.dmg` · `cemd_mac.zip` ·
`cemd_linux.AppImage` · `cemd_linux.deb` · `cemd.apk` ·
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
