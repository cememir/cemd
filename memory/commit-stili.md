---
name: commit-stili
description: cemd deposunda commit mesajları Türkçe, asistan/araç referansı yok ve Co-Authored-By satırı eklenmez
metadata:
  type: feedback
---

> Not: git akışının tamamı `CLAUDE.md` → "Git akışı" bölümünde — burada sadece gerekçe var.

Bu depoda commit mesajlarına **`Co-Authored-By: Claude ...` satırı eklenmez** ve mesajlarda hiçbir
asistan/araç adı geçmez. Mesajlar Türkçe + Conventional Commits önekli (`feat(gui):`, `ci:`, `docs:`).

**Why:** Depo herkese açık (github.com/cememir/cemd) ve geçmişin tek yazarlı, temiz görünmesi
isteniyor. Bu, global CLAUDE.md'deki varsayılan commit footer kuralının bilinçli istisnası —
önceki oturumda ayrıca istenip `TODO.md`'ye "temiz geçmiş" maddesi olarak işlendi.

**How to apply:** `git commit` çağrılarında footer ekleme. Yeni dosya/yorum yazarken de asistan
referansı bırakma. Bkz. [[proje-durumu]].
