# Mermaid diyagram örnekleri

Markdown içinde ` ```mermaid ` çitiyle yazılan bloklar önizlemede diyagrama dönüşür.

## Akış şeması

```mermaid
graph TD;
  A[Markdown yaz] --> B{Önizleme doğru mu?};
  B -->|Evet| C[Kaydet];
  B -->|Hayır| D[Düzelt];
  D --> A;
  C --> E([Yayınla]);
```

## Sıra diyagramı

```mermaid
sequenceDiagram
  participant K as Kullanıcı
  participant E as Editör
  participant Ö as Önizleme
  K->>E: satır yaz
  E->>Ö: blok render et
  Ö-->>E: satır eşlemesi
  E-->>K: iki pano hizalı
```

## Durum diyagramı

```mermaid
stateDiagram-v2
  [*] --> Taslak
  Taslak --> Düzenleniyor: yaz
  Düzenleniyor --> Kaydedildi: Ctrl+S
  Kaydedildi --> Düzenleniyor: değiştir
  Kaydedildi --> [*]
```

## Pasta grafiği

```mermaid
pie title Platform dağılımı
  "Linux" : 35
  "Windows" : 30
  "macOS" : 15
  "Android" : 15
  "iOS" : 5
```

## Zaman çizelgesi

```mermaid
gantt
  title Sürüm planı
  dateFormat YYYY-MM-DD
  section Çekirdek
  Terminal sürümü    :done, t1, 2026-07-27, 1d
  Masaüstü GUI       :done, t2, 2026-07-27, 1d
  section Mobil
  Android APK        :done, m1, 2026-07-27, 1d
  iOS IPA            :active, m2, 2026-07-27, 2d
```
