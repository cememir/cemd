# cemd — Markdown örneği

Bu dosya cemd'in desteklediği Markdown öğelerini tek sayfada gösterir.
**Bölünmüş görünümde** kaydırdığında iki pano aynı satırda kalır: solda
düzenlediğin bloğun karşılığı sağda tam hizasında durur.

## Metin biçimleri

**Kalın**, *italik*, ***ikisi birden***, ~~üstü çizili~~, `satır içi kod`
ve [bağlantı](https://github.com/cememir/cemd).

> Alıntı bloğu. Uzun alıntılar birden çok satıra yayılabilir ve
> önizlemede sol kenarında renkli bir çizgiyle gösterilir.

## Listeler

- Madde işaretli liste
- İkinci madde
  - İç içe madde
  - Bir tane daha

1. Numaralı liste
2. İkinci sıra

3. Araya boş satır girse de sayaç bozulmaz

- [x] Tamamlanmış görev
- [ ] Bekleyen görev

## Tablo

| Platform | Paket | Durum |
|----------|-------|-------|
| Linux | AppImage, deb | ✅ |
| Windows | exe (kurulum + taşınabilir) | ✅ |
| macOS | dmg, zip | ✅ |
| Android | apk | ✅ |
| iOS | ipa (imzasız) | ✅ |

## Kod blokları

```go
// terminal sürümü tek statik binary olarak derlenir
func main() {
    p := tea.NewProgram(initialModel(""), tea.WithAltScreen())
    if _, err := p.Run(); err != nil {
        os.Exit(1)
    }
}
```

```bash
cemd notlar.md      # dosyayı aç
cemd -v             # sürümü göster
```

## Yatay çizgi

---

## Bağlantı tanımları

Tanımlı bağlantılar da çalışır: [depo][repo] ve [sürümler][rel].

[repo]: https://github.com/cememir/cemd
[rel]: https://github.com/cememir/cemd/releases
