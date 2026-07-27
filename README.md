# cemd

**Terminalde canlı önizlemeli, çok-platformlu Markdown editörü.**

`cemd`, terminalde Markdown dosyalarını **düzenlerken sağ tarafta anlık render** edilmiş halini
gösterir. Tek statik binary — Linux, macOS ve Windows'ta kurulum gerektirmeden çalışır.

## Özellikler

- ✍️ **Bölünmüş görünüm** — solda düzenle, sağda canlı render
- 🎨 Güzel Markdown render (kod blokları, tablolar, listeler, alıntılar)
- 🔀 Üç görünüm modu: bölünmüş / sadece düzenle / sadece önizleme (`Ctrl+E`)
- 🖱️ Fare ile kaydırma, satır numaraları
- 🌗 Terminal temasına göre otomatik açık/koyu stil
- 📦 Tek binary, bağımlılıksız — Linux / macOS / Windows (x86_64 + ARM64)

## İndir (en son sürüm)

Bağlantılar her zaman **en son sürümü** doğrudan indirir:

| Platform | İndir |
|----------|-------|
| 🪟 Windows | [Kurulum (.exe)](https://github.com/cememir/cemd/releases/latest/download/cemd_win_setup.exe) · [Taşınabilir](https://github.com/cememir/cemd/releases/latest/download/cemd_win_portable.exe) |
| 🍎 macOS | [.dmg](https://github.com/cememir/cemd/releases/latest/download/cemd_mac.dmg) |
| 🐧 Linux | [.AppImage](https://github.com/cememir/cemd/releases/latest/download/cemd_linux.AppImage) · [.deb](https://github.com/cememir/cemd/releases/latest/download/cemd_linux.deb) |
| 🤖 Android | [.apk](https://github.com/cememir/cemd/releases/latest/download/cemd.apk) |
| ⌨️ Terminal (CLI) | [Linux x64](https://github.com/cememir/cemd/releases/latest/download/cemd_linux_amd64.tar.gz) · [Linux arm64](https://github.com/cememir/cemd/releases/latest/download/cemd_linux_arm64.tar.gz) · [macOS arm64](https://github.com/cememir/cemd/releases/latest/download/cemd_darwin_arm64.tar.gz) · [macOS x64](https://github.com/cememir/cemd/releases/latest/download/cemd_darwin_amd64.tar.gz) · [Windows x64](https://github.com/cememir/cemd/releases/latest/download/cemd_windows_amd64.zip) |

> Sürüm numaraları tarih-saat biçimindedir: `YYYYMMDD.HHMMSS` (ör. `20260727.151621`).

## Kurulum

### Hazır binary (önerilen)
[Releases](https://github.com/cememir/cemd/releases) sayfasından işletim sistemine uygun arşivi indir,
çıkar ve `cemd` (Windows'ta `cemd.exe`) dosyasını PATH'e koy.

### Go ile
```bash
go install github.com/cememir/cemd@latest
```

### Kaynaktan derle
```bash
git clone https://github.com/cememir/cemd
cd cemd
go build -o cemd .
```

## Kullanım

```bash
cemd              # boş tampon
cemd notlar.md    # dosyayı aç
```

### Tuşlar
| Tuş | İşlev |
|-----|-------|
| `Ctrl+S` | Kaydet |
| `Ctrl+E` | Görünüm değiştir (bölünmüş → düzenle → önizleme) |
| `Tab` | Bölünmüş modda odak (editör ↔ önizleme kaydırma) |
| `Ctrl+G` / `F1` | Yardım |
| `Ctrl+Q` / `Ctrl+C` | Çık |

## Masaüstü GUI (`gui/`)

Terminal sürümünün yanında bir de **masaüstü GUI** uygulaması var (`gui/` klasörü): Notepad++ tarzı
arayüz, canlı önizleme, **mermaid diyagramları** ve **animasyonlu SVG** desteği, `.md` dosyalarını
çift-tık / sağ-tık ile açma.

```bash
cd gui
npm install
npm start          # geliştirme
npm run dist       # bu platform için paket üret (installer)
```

### Tüm platformlar
GUI, tek bir web tabanlı çekirdekten tüm platformlara paketlenir (GitHub Actions ile):

| Platform | Paket | Nasıl |
|----------|-------|-------|
| Windows | `.exe` (kurulum + taşınabilir) | Electron |
| macOS | `.dmg`, `.zip` | Electron |
| Linux | `.AppImage`, `.deb` | Electron |
| Android | `.apk` | Capacitor |
| Web | tarayıcıda çalışır | aynı çekirdek |

Hazır paketler [Releases](https://github.com/cememir/cemd/releases) sayfasında.

#### Android APK (yerel derleme)
```bash
cd gui
npm install
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug   # app-debug.apk
```

## Lisans
MIT — bkz. [LICENSE](LICENSE).
