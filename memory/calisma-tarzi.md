---
name: calisma-tarzi
description: Oturum başında keşif yapılmadan TODO.md + CLAUDE.md üzerinden devam edilmesi isteniyor (token disiplini)
metadata:
  type: feedback
---

> Not: memory/token disiplini kuralları global `~/.claude/CLAUDE.md`'de — burada sadece bu projedeki uygulanışı.

Kullanıcı bu projede **token israfı istemiyor**: her oturumda depoyu baştan taramak, dosyaları
yeniden okumak veya durumu yeniden keşfetmek yerine `CLAUDE.md` + `TODO.md` + bu dizin üzerinden
devam edilmeli.

**Why:** İskelet bitti; proje `gui/node_modules` dahil 17 binden fazla dosya içeriyor, geniş tarama
pahalı ve gereksiz.

**How to apply:** Oturuma `git pull` + `TODO.md` ile başla, işi 🟡 olarak oturum etiketiyle işaretle,
bitince ✅ yap ve push et. Sadece dokunacağın dosyaları oku — `gui/node_modules` ve `gui/dist`
altına hiç girme. Bitince ilgili memory dosyasını güncelle. Bkz. [[proje-durumu]].
