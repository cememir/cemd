"use strict";
/* OTOMATİK ÜRETİLDİ — elle düzenleme. Kaynak: gui/examples/, üreten: npm run examples */
window.CEMD_EXAMPLES = [
  {
    "name": "animasyon.svg",
    "label": "Animasyonlu SVG",
    "text": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"420\" height=\"180\" viewBox=\"0 0 420 180\">\n  <!-- nabız atan daire -->\n  <circle cx=\"70\" cy=\"90\" r=\"26\" fill=\"#8b83ff\">\n    <animate attributeName=\"r\" values=\"26;44;26\" dur=\"2.4s\" repeatCount=\"indefinite\"/>\n    <animate attributeName=\"opacity\" values=\"1;.35;1\" dur=\"2.4s\" repeatCount=\"indefinite\"/>\n  </circle>\n\n  <!-- dönen kare -->\n  <rect x=\"185\" y=\"65\" width=\"50\" height=\"50\" rx=\"10\" fill=\"none\" stroke=\"#4f46e5\" stroke-width=\"6\">\n    <animateTransform attributeName=\"transform\" type=\"rotate\"\n                      from=\"0 210 90\" to=\"360 210 90\" dur=\"4s\" repeatCount=\"indefinite\"/>\n  </rect>\n\n  <!-- yol boyunca ilerleyen nokta -->\n  <path id=\"yol\" d=\"M300 130 Q340 40 380 130\" fill=\"none\" stroke=\"#94a0b6\" stroke-width=\"3\" stroke-dasharray=\"5 5\"/>\n  <circle r=\"9\" fill=\"#8b83ff\">\n    <animateMotion dur=\"3s\" repeatCount=\"indefinite\" rotate=\"auto\">\n      <mpath href=\"#yol\"/>\n    </animateMotion>\n  </circle>\n\n  <!-- renk geçişli çubuk -->\n  <rect x=\"30\" y=\"150\" width=\"360\" height=\"8\" rx=\"4\" fill=\"#4f46e5\">\n    <animate attributeName=\"width\" values=\"60;360;60\" dur=\"3.6s\" repeatCount=\"indefinite\"/>\n  </rect>\n</svg>\n"
  },
  {
    "name": "diyagram.mmd",
    "label": "Mermaid kaynağı (.mmd)",
    "text": "graph LR;\n  A[Kaynak: main.go] --> B[Blok ayrıştırma];\n  B --> C[Blok bazlı render];\n  C --> D[(Satır eşleme tablosu)];\n  D --> E[Editör kaydırma];\n  D --> F[Önizleme kaydırma];\n  E <--> F;\n"
  },
  {
    "name": "mermaid.md",
    "label": "Mermaid diyagramları",
    "text": "# Mermaid diyagram örnekleri\n\nMarkdown içinde ` ```mermaid ` çitiyle yazılan bloklar önizlemede diyagrama dönüşür.\n\n## Akış şeması\n\n```mermaid\ngraph TD;\n  A[Markdown yaz] --> B{Önizleme doğru mu?};\n  B -->|Evet| C[Kaydet];\n  B -->|Hayır| D[Düzelt];\n  D --> A;\n  C --> E([Yayınla]);\n```\n\n## Sıra diyagramı\n\n```mermaid\nsequenceDiagram\n  participant K as Kullanıcı\n  participant E as Editör\n  participant Ö as Önizleme\n  K->>E: satır yaz\n  E->>Ö: blok render et\n  Ö-->>E: satır eşlemesi\n  E-->>K: iki pano hizalı\n```\n\n## Durum diyagramı\n\n```mermaid\nstateDiagram-v2\n  [*] --> Taslak\n  Taslak --> Düzenleniyor: yaz\n  Düzenleniyor --> Kaydedildi: Ctrl+S\n  Kaydedildi --> Düzenleniyor: değiştir\n  Kaydedildi --> [*]\n```\n\n## Pasta grafiği\n\n```mermaid\npie title Platform dağılımı\n  \"Linux\" : 35\n  \"Windows\" : 30\n  \"macOS\" : 15\n  \"Android\" : 15\n  \"iOS\" : 5\n```\n\n## Zaman çizelgesi\n\n```mermaid\ngantt\n  title Sürüm planı\n  dateFormat YYYY-MM-DD\n  section Çekirdek\n  Terminal sürümü    :done, t1, 2026-07-27, 1d\n  Masaüstü GUI       :done, t2, 2026-07-27, 1d\n  section Mobil\n  Android APK        :done, m1, 2026-07-27, 1d\n  iOS IPA            :active, m2, 2026-07-27, 2d\n```\n"
  },
  {
    "name": "ornek.md",
    "label": "Markdown örneği",
    "text": "# cemd — Markdown örneği\n\nBu dosya cemd'in desteklediği Markdown öğelerini tek sayfada gösterir.\n**Bölünmüş görünümde** kaydırdığında iki pano aynı satırda kalır: solda\ndüzenlediğin bloğun karşılığı sağda tam hizasında durur.\n\n## Metin biçimleri\n\n**Kalın**, *italik*, ***ikisi birden***, ~~üstü çizili~~, `satır içi kod`\nve [bağlantı](https://github.com/cememir/cemd).\n\n> Alıntı bloğu. Uzun alıntılar birden çok satıra yayılabilir ve\n> önizlemede sol kenarında renkli bir çizgiyle gösterilir.\n\n## Listeler\n\n- Madde işaretli liste\n- İkinci madde\n  - İç içe madde\n  - Bir tane daha\n\n1. Numaralı liste\n2. İkinci sıra\n\n3. Araya boş satır girse de sayaç bozulmaz\n\n- [x] Tamamlanmış görev\n- [ ] Bekleyen görev\n\n## Tablo\n\n| Platform | Paket | Durum |\n|----------|-------|-------|\n| Linux | AppImage, deb | ✅ |\n| Windows | exe (kurulum + taşınabilir) | ✅ |\n| macOS | dmg, zip | ✅ |\n| Android | apk | ✅ |\n| iOS | ipa (imzasız) | ✅ |\n\n## Kod blokları\n\n```go\n// terminal sürümü tek statik binary olarak derlenir\nfunc main() {\n    p := tea.NewProgram(initialModel(\"\"), tea.WithAltScreen())\n    if _, err := p.Run(); err != nil {\n        os.Exit(1)\n    }\n}\n```\n\n```bash\ncemd notlar.md      # dosyayı aç\ncemd -v             # sürümü göster\n```\n\n## Yatay çizgi\n\n---\n\n## Bağlantı tanımları\n\nTanımlı bağlantılar da çalışır: [depo][repo] ve [sürümler][rel].\n\n[repo]: https://github.com/cememir/cemd\n[rel]: https://github.com/cememir/cemd/releases\n"
  }
];
