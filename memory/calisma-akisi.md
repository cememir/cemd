---
name: calisma-akisi
description: Her adımda TODO.md, tamamlanan her işte README, her kararda memory güncellenip ayrı commit ile push edilmeli
metadata:
  type: feedback
---

> Not: oturum etiketi biçimi ve memory disiplini global `~/.claude/CLAUDE.md`'de — burada bu projedeki uygulanışı.

Kullanıcının bu projede istediği çalışma düzeni (2026-07-27 oturumunda üç ayrı talimatla netleşti):

1. **Her işlemde `TODO.md` güncellenir** — işe başlarken 🟡 (oturum etiketi + saat), bitince ✅.
2. **Tamamlanan her işte `README.md` güncellenir** — özellik kullanıcıya nasıl görünüyorsa öyle yazılır.
3. **Her kararda `memory/` güncellenir** — kalıcı kural ise `CLAUDE.md`'ye, durum/feedback ise buraya.
4. **Her iş ayrı commit** ve iş bitince **push**.

**Why:** Depo birden çok bilgisayardan ve paralel agent oturumlarından işleniyor; durum yalnız
commit'lerde değil, TODO + README + memory üçlüsünde de güncel olmalı ki başka bir oturum
kaldığı yerden devam edebilsin.

**How to apply:** Bir işi bitirir bitirmez sırayla: kod → test → TODO ✅ → README → memory →
`git commit` → `git push`. Toplu commit yapma, işleri tek commit'te birleştirme.
Bkz. [[proje-durumu]], [[commit-stili]].
