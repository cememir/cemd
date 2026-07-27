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
altında üretildi (parola `~/.keys/cemd-secrets.txt`); **4 GitHub secret'ı hâlâ tanımlanmadı**.

**Bilinen tuzak:** Secret'sız CI her koşuda yeni bir "Android Debug" sertifikası üretiyor
(`20260727.172621` APK'sının sertifikası derleme anında, 17:28'de oluşmuş). İmza her sürümde
değiştiği için telefonda üzerine güncelleme "ayrıştırma sorunu" verip başarısız oluyor —
uygulamayı kaldırıp kurmak gerekiyor. Sabit keystore + 4 secret bunu kalıcı çözer.
Güncel liste ve oturum etiketleri [[TODO.md]] dosyasında.

**Why:** Yeni oturumda "ne eksik" diye tüm depoyu taramak token israfı; ana iskelet bitti, sıfırdan
keşif gerekmiyor.

**How to apply:** Yeni bir istek gelirse önce `TODO.md`'yi oku, oradaki ⬜ maddelerle eşleştir.
Mimari yeniden keşfi yapma — `CLAUDE.md` yeterli. Bkz. [[yayin-referanslari]], [[commit-stili]].
