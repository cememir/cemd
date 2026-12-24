# cemd

**Terminalde canlı önizlemeli, çok-platformlu Markdown editörü.**

`cemd`, terminalde Markdown dosyalarını **düzenlerken sağ tarafta anlık render** edilmiş halini
gösterir. Tek statik binary — Linux, macOS ve Windows'ta kurulum gerektirmeden çalışır.

## Özellikler

- ✍️ **Bölünmüş görünüm** — solda düzenle, sağda canlı render
- 🔗 **Satır senkronlu kaydırma** — hangi panoyu kaydırırsan diğeri aynı içeriğe hizalanır
- 🎨 Güzel Markdown render (kod blokları, tablolar, listeler, alıntılar)
- 🔀 Üç görünüm modu: bölünmüş / sadece düzenle / sadece önizleme (`Ctrl+E`)
- ↩️ Geri/ileri al, satır taşıma-çoğaltma-silme, liste maddelerinin otomatik devamı
- 🔎 Belge içinde arama (ileri/geri, başa sarmalı)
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
| 🤖 Android | [.apk](https://github.com/cememir/cemd/releases/latest/download/cemd.apk) · [.aab](https://github.com/cememir/cemd/releases/latest/download/cemd.aab) |
| 📱 iOS | [.ipa (imzasız)](https://github.com/cememir/cemd/releases/latest/download/cemd_ios_unsigned.ipa) — AltStore/Sideloadly ile yan yükleme |
| ⌨️ Terminal (CLI) | [Linux x64](https://github.com/cememir/cemd/releases/latest/download/cemd_linux_amd64.tar.gz) · [Linux arm64](https://github.com/cememir/cemd/releases/latest/download/cemd_linux_arm64.tar.gz) · [macOS arm64](https://github.com/cememir/cemd/releases/latest/download/cemd_darwin_arm64.tar.gz) · [macOS x64](https://github.com/cememir/cemd/releases/latest/download/cemd_darwin_amd64.tar.gz) · [Windows x64](https://github.com/cememir/cemd/releases/latest/download/cemd_windows_amd64.zip) |

> **Ubuntu 24.04 ve sonrası:** `.deb` paketini kur. AppImage orada `libfuse2t64` paketini ister ve
> Chromium sandbox'ı kısıtlandığı için yalnız `./cemd_linux.AppImage --no-sandbox` ile açılır.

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
Tam liste uygulamada `Ctrl+G` ile açılır.

| Tuş | İşlev |
|-----|-------|
| `Ctrl+O` / `Ctrl+S` / `F2` | Aç · kaydet · farklı kaydet |
| `Ctrl+Z` / `Ctrl+Y` | Geri al · ileri al (hızlı yazma tek adımda toplanır) |
| `Ctrl+F` / `Ctrl+N` / `Ctrl+P` | Ara · sonraki · önceki eşleşme |
| `Ctrl+D` / `Ctrl+K` | Satırı çoğalt · sil |
| `Alt+↑` / `Alt+↓` | Satırı yukarı / aşağı taşı |
| `Enter` | Liste, görev ve alıntı maddelerini sürdürür (numaralı listede sayaç artar) |
| `Ctrl+E` | Görünüm değiştir (bölünmüş → düzenle → önizleme) |
| `Tab` | Bölünmüş modda odak (editör ↔ önizleme kaydırma) |
| `Ctrl+G` / `F1` | Yardım |
| `Ctrl+Q` / `Ctrl+C` | Çık |

## Örnek dosyalar

Uygulama dört örnek dosyayla birlikte gelir:

| Dosya | İçerik |
|-------|--------|
| `ornek.md` | Markdown öğelerinin tamamı (başlık, tablo, liste, kod, alıntı, bağlantı tanımı) |
| `mermaid.md` | Akış, sıra, durum, pasta ve zaman çizelgesi diyagramları |
| `diyagram.mmd` | Saf mermaid kaynağı — açılırken otomatik olarak mermaid çitine sarılır |
| `animasyon.svg` | SMIL animasyonlu SVG (nabız, dönme, yol boyunca hareket) |

- **Masaüstü:** ilk açılışta `Belgeler/cemd-örnekler` klasörüne kopyalanır
  (var olan dosyaların üzerine yazılmaz). Menü: **Dosya → Örnek Dosyalar Klasörü**.
- **Her platformda:** araç çubuğundaki **Örnekler…** listesinden doğrudan açılır — Android ve
  web dahil, dosya sistemi gerekmez.
- `.mmd` / `.svg` dosyaları Markdown'a dönüştürülerek açılır ve **yeni tampon** olarak
  işaretlenir; kaydetmek özgün dosyanın üzerine yazmaz, "Farklı Kaydet"e düşer.

Örnekleri değiştirdikten sonra gömülü kopyayı yenile:
```bash
cd gui && npm run examples     # examples/ + style.css → renderer/embedded.js
```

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

### GUI kısayolları
Tam liste uygulamada **F1** ile açılır (araç çubuğundaki **?** düğmesi de aynısını açar).

| Kısayol | İşlev |
|---------|-------|
| `Ctrl+N` / `Ctrl+O` / `Ctrl+S` / `Ctrl+Shift+S` | Yeni · Aç · Kaydet · Farklı kaydet |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Geri al · İleri al (biçimlendirme düğmeleri dahil) |
| `Ctrl+F` / `Ctrl+H` | Ara · ara ve değiştir (sayaç, harf duyarlılığı, başa sarma) |
| `F3` / `Shift+F3` | Sonraki · önceki eşleşme |
| `Tab` / `Shift+Tab` | Girinti ekle / kaldır (çok satırlı seçimde toplu) |
| `Alt+↑` / `Alt+↓` | Satırı yukarı / aşağı taşı |
| `Ctrl+Shift+D` / `Ctrl+Shift+K` | Satırı çoğalt / sil |
| `Enter` | Liste, görev ve alıntı maddelerini sürdürür (numaralı listede sayaç artar) |
| `Ctrl+B` / `Ctrl+I` / `Ctrl+` `` ` `` / `Ctrl+Shift+X` | Kalın · italik · kod · üstü çizili (ikinci basışta kalkar) |
| `Ctrl+K` / `Ctrl+Shift+I` | Bağlantı · görsel |
| `Ctrl+Alt+1…6` / `Ctrl+Alt+0` | Başlık seviyesi · başlığı kaldır |
| `Ctrl+Shift+L / O / G / Q` | Madde · numaralı · görev listesi · alıntı |
| `Ctrl+Shift+T / C / M / H` | Tablo · kod bloğu · mermaid · yatay çizgi |
| `Ctrl+Shift+E` / `Ctrl+P` | HTML olarak dışa aktar · yazdır / PDF |
| `Ctrl+1` / `Ctrl+2` / `Ctrl+3` | Bölünmüş · düzenle · önizleme |
| `Ctrl+D` / `F1` | Tema · kısayol yardımı |

### Diğer masaüstü işlevleri

- **Son dosyalar** — Dosya menüsünde son 10 belge (var olmayanlar listeden düşer)
- **Otomatik yenileme** — açık dosya başka bir programda değişirse son hali yüklenir ve bildirilir;
  kaydedilmemiş değişikliğiniz varsa önce sorulur
- **Sürükle-bırak** — pencereye bırakılan `.md` / `.mmd` / `.svg` dosyası açılır
- **Kapanış koruması** — kaydedilmemiş değişiklik varsa "Kaydet ve çık / Kaydetmeden çık / Vazgeç"
- **Taslak kurtarma** — yazılan metin sürekli yerel depoya yazılır; dosya açık değilken uygulama
  yeniden başlarsa taslak geri yüklenir (Android ve web dahil)
- **HTML dışa aktarma** — stil gömülü, betik içermeyen tek dosya; `Ctrl+P` ile PDF'e yazdırma
- **Durum çubuğu** — kelime/karakter/seçim sayısı, satır-sütun konumu, tahmini okuma süresi

### Tüm platformlar
GUI, tek bir web tabanlı çekirdekten tüm platformlara paketlenir (GitHub Actions ile):

| Platform | Paket | Nasıl |
|----------|-------|-------|
| Windows | `.exe` (kurulum + taşınabilir) | Electron |
| macOS | `.dmg`, `.zip` | Electron |
| Linux | `.AppImage`, `.deb` | Electron |
| Android | `.apk`, `.aab` | Capacitor |
| iOS | `.ipa` (imzasız) | Capacitor |
| Web | tarayıcıda çalışır | aynı çekirdek |

Hazır paketler [Releases](https://github.com/cememir/cemd/releases) sayfasında.

#### Android APK (yerel derleme)
```bash
cd gui
npm install
npx cap add android
npx cap sync android
npx capacitor-assets generate --android     # ikonları assets/icon.png'den üret
cd android && ./gradlew assembleDebug       # app-debug.apk
```

#### Android — imzalı sürüm
CI, aşağıdaki GitHub secret'ları tanımlıysa **imzalı APK + AAB** üretir; tanımlı değilse debug APK'ya düşer.

| Secret | İçerik |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 cemd.keystore` çıktısı |
| `ANDROID_KEYSTORE_PASSWORD` | keystore parolası |
| `ANDROID_KEY_ALIAS` | anahtar takma adı |
| `ANDROID_KEY_PASSWORD` | anahtar parolası |

Keystore üretimi:
```bash
keytool -genkeypair -v -keystore cemd.keystore -alias cemd \
        -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 cemd.keystore    # çıktıyı ANDROID_KEYSTORE_BASE64 secret'ına yapıştır
```

#### iOS (imzasız)
`ios-release` iş akışı macOS runner'da imzasız `.ipa` üretir. App Store'a yüklenemez;
AltStore / Sideloadly ile yan yüklenir. Yerel derleme (macOS + Xcode gerekir):
```bash
cd gui && npx cap add ios && npx cap sync ios
open ios/App/App.xcworkspace
```

## Uygulama ikonu
Kaynak: `gui/assets/icon.svg` → `icon.png` (1024×1024) + `splash.png` (2732×2732).
Electron ikonu doğrudan bu PNG'den, Android/iOS ikonları CI'da `capacitor-assets` ile üretilir.
İkonu değiştirirsen:
```bash
cd gui/assets && convert -background none icon.svg -resize 1024x1024 icon.png
cp icon.png ../renderer/icon.png
```

## Lisans
MIT — bkz. [LICENSE](LICENSE).
