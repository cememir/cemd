---
name: proje-durumu
description: cemd'in üç ürünü de (CLI, GUI, APK) yayında; ilk timestamp sürümü 20260727.152620, kalan işler kozmetik/opsiyonel
metadata:
  type: project
---

> Not: mimari, sürümleme şeması, derleme komutları ve çıktı adları `CLAUDE.md`'de tutuluyor — burada tekrar yok.

2026-07-27 itibarıyla cemd'in **üç ürünü de tamamlandı ve yayınlandı**: terminal (Go), masaüstü GUI
(Electron), Android (Capacitor). İlk tarih-saat sürümü `20260727.152620` etiketiyle tüm platformlar
için çıktı; README'deki `releases/latest/download/...` linkleri çalışıyor.

2026-07-27 16:20'de ikon zinciri, imzalı Android (APK+AAB) desteği ve iOS hedefi de eklendi —
kod tarafında TODO boşaldı. Kalan maddeler **kod değil, hesap/ortam işi**: GitHub token yenileme,
eski `v0.1.0`/`v0.1.1` tag+release temizliği (silme komutu güvenlik sınıflandırıcısınca engellendi,
elle yapılmalı), keystore + 4 GitHub secret'ının tanımlanması.

`20260727.165422` sürümü yayınlandı: dört iş akışı da yeşil, 15 dosya (iOS `.ipa` dahil — imzasız
iOS derlemesi CI'da **çalışıyor**, cihazda denenmedi). Keystore secret'ları tanımlı olmadığı için
`cemd.aab` henüz üretilmiyor, Android debug APK'ya düşüyor.

2026-07-27 18:50: her iki sürüm de "tam editör" seviyesine çıkarıldı — geri/ileri al, arama
(GUI'de değiştirme dahil), satır taşıma/çoğaltma/silme, liste maddelerinin otomatik devamı,
başlık/tablo/görev kısayolları, HTML dışa aktarma + PDF yazdırma, taslak kurtarma, son dosyalar,
sürükle-bırak, kapanış koruması, F1 kısayol paneli. Android imza anahtarı `~/.keys/cemd.keystore`
altında üretildi (parola `~/.keys/cemd-secrets.txt`) ve 4 GitHub secret'ı tanımlandı.

**Çözülen tuzak (2026-07-27 18:35):** Secret'sız CI her koşuda yeni bir "Android Debug"
sertifikası üretiyordu; imza değiştiği için telefonda güncelleme "ayrıştırma sorunu" veriyordu.
4 secret `gh secret set` ile tanımlandı, artık APK `CN=cemd` sertifikasıyla imzalanıyor ve
`cemd.aab` de üretiliyor. **Son bir kez** kaldır-kur gerekti (kurulu sürüm debug imzalıydı);
bundan sonra güncellemeler üstüne kurulur. Anahtar `~/.keys/` altında ve yedeklenmeli —
kaybolursa uygulama bir daha güncellenemez.
Güncel liste ve oturum etiketleri [[TODO.md]] dosyasında.

**Why:** Yeni oturumda "ne eksik" diye tüm depoyu taramak token israfı; ana iskelet bitti, sıfırdan
keşif gerekmiyor.

**How to apply:** Yeni bir istek gelirse önce `TODO.md`'yi oku, oradaki ⬜ maddelerle eşleştir.
Mimari yeniden keşfi yapma — `CLAUDE.md` yeterli. Bkz. [[yayin-referanslari]], [[commit-stili]].

2026-12-07: GUI'de diskte değişen dosyayı otomatik yenileme `20261207.134722` ile yayınlandı (4 iş akışı
yeşil, 16 dosya). Önceki sürümlerde `gui-release.yml` YAML hatası yüzünden masaüstü paketi çıkmıyordu.

2026-12-24: `20261224.183124` yayınlandı (iOS hariç; açık iş `TODO.md`'de). `.deb` artık `chrome-sandbox`'ı
4755 kurar; AppImage Ubuntu 24.04+'da hâlâ `--no-sandbox` ister, sandbox bilinçli olarak kapatılmadı.
