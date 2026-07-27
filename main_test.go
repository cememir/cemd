package main

import (
	"strings"
	"testing"
)

const sample = `# Başlık

Bir paragraf
ikinci satır.

` + "```go" + `
kod := 1

// çit içindeki boş satır bloğu bölmemeli
` + "```" + `

1. birinci
2. ikinci

3. üçüncü

Son paragraf.`

func blocksOf(t *testing.T, src string) []block {
	t.Helper()
	return splitBlocks(strings.Split(src, "\n"))
}

func TestSplitBlocksKodCitiniBolmez(t *testing.T) {
	bs := blocksOf(t, sample)
	var fenced *block
	for i := range bs {
		if strings.HasPrefix(bs[i].src, "```go") {
			fenced = &bs[i]
		}
	}
	if fenced == nil {
		t.Fatal("kod çiti bloğu bulunamadı")
	}
	if !strings.HasSuffix(fenced.src, "```") {
		t.Errorf("kod çiti kapanışı bloğa dahil değil:\n%s", fenced.src)
	}
	// ```go · kod · boş satır · yorum · ``` = 5 satır
	if got := strings.Count(fenced.src, "\n") + 1; got != 5 {
		t.Errorf("çit bloğu satır sayısı = %d, beklenen 5", got)
	}
}

func TestSplitBlocksListeleriBirlestirir(t *testing.T) {
	bs := blocksOf(t, sample)
	for _, b := range bs {
		if strings.HasPrefix(b.src, "1. birinci") {
			if !strings.Contains(b.src, "3. üçüncü") {
				t.Errorf("boş satırla ayrılmış liste blokları birleşmedi:\n%s", b.src)
			}
			return
		}
	}
	t.Fatal("liste bloğu bulunamadı")
}

func TestSplitBlocksSatirAraliklariBitisik(t *testing.T) {
	bs := blocksOf(t, sample)
	for i, b := range bs {
		if b.srcStart > b.srcEnd {
			t.Errorf("blok %d ters aralık: %d..%d", i, b.srcStart, b.srcEnd)
		}
		if i > 0 && b.srcStart <= bs[i-1].srcEnd {
			t.Errorf("blok %d önceki blokla çakışıyor: %d <= %d", i, b.srcStart, bs[i-1].srcEnd)
		}
	}
}

// eşlemenin her iki yönde de doğru bloğa düştüğünü doğrular
func TestSatirEslemesiGidisDonus(t *testing.T) {
	m := model{}
	m.blocks = blocksOf(t, sample)
	line := 0
	for i := range m.blocks {
		m.blocks[i].outStart = line
		m.blocks[i].outLines = m.blocks[i].srcEnd - m.blocks[i].srcStart + 1
		line += m.blocks[i].outLines + 1
	}
	for _, b := range m.blocks {
		for src := b.srcStart; src <= b.srcEnd; src++ {
			out := m.srcToOut(src)
			if out < b.outStart || out >= b.outStart+b.outLines {
				t.Fatalf("kaynak satır %d, blok dışına eşlendi: %d (blok %d..%d)", src, out, b.outStart, b.outStart+b.outLines-1)
			}
			if back := m.outToSrc(out); back < b.srcStart || back > b.srcEnd {
				t.Fatalf("çıktı satırı %d, kaynak bloğun dışına döndü: %d (blok %d..%d)", out, back, b.srcStart, b.srcEnd)
			}
		}
	}
}

func TestHTMLBloguBolunmez(t *testing.T) {
	doc := "metin\n\n<svg width=\"10\">\n  <circle r=\"2\"/>\n\n  <rect x=\"1\"/>\n</svg>\n\nson"
	bs := blocksOf(t, doc)
	var found bool
	for _, b := range bs {
		if strings.HasPrefix(b.src, "<svg") {
			found = true
			if !strings.Contains(b.src, "</svg>") {
				t.Errorf("svg bloğu kapanış etiketini içermiyor:\n%s", b.src)
			}
			if !strings.Contains(b.src, "<rect") {
				t.Errorf("boş satır sonrası içerik bloğa dahil değil:\n%s", b.src)
			}
		}
	}
	if !found {
		t.Fatal("svg bloğu bulunamadı")
	}
	if n := len(bs); n != 3 { // metin · svg · son
		t.Errorf("blok sayısı = %d, beklenen 3", n)
	}
}

func TestVoidEtiketBelgeyiYutmaz(t *testing.T) {
	doc := "<img src=\"a.png\">\n\nsonraki paragraf\n\nson"
	if n := len(blocksOf(t, doc)); n != 3 {
		t.Errorf("blok sayısı = %d, beklenen 3 (void etiket sonrası bloklar yutulmamalı)", n)
	}
}

func TestBaglantiTanimlari(t *testing.T) {
	lines := []string{"[a]: https://a", "metin [b][a]", "  [c]: https://c"}
	if got := linkDefs(lines); got != "[a]: https://a\n  [c]: https://c" {
		t.Errorf("linkDefs = %q", got)
	}
	if !onlyLinkDefs("[a]: https://a\n[b]: https://b") {
		t.Error("yalnız tanımdan oluşan blok tanınmadı")
	}
	if onlyLinkDefs("[a]: https://a\nmetin") {
		t.Error("metin içeren blok tanım bloğu sayıldı")
	}
}

func TestSatirIslemleri(t *testing.T) {
	l := []string{"bir", "iki", "üç"}
	if got := strings.Join(duplicateLine(l, 1), "|"); got != "bir|iki|iki|üç" {
		t.Errorf("duplicateLine = %q", got)
	}
	if got := strings.Join(deleteLine(l, 0), "|"); got != "iki|üç" {
		t.Errorf("deleteLine = %q", got)
	}
	if got := strings.Join(deleteLine([]string{"tek"}, 0), "|"); got != "" {
		t.Errorf("son satır silinince boş belge kalmalı, %q geldi", got)
	}
	if got, r := moveLine(l, 2, -1); strings.Join(got, "|") != "bir|üç|iki" || r != 1 {
		t.Errorf("moveLine yukarı = %q, satır %d", strings.Join(got, "|"), r)
	}
	if got, r := moveLine(l, 0, -1); strings.Join(got, "|") != "bir|iki|üç" || r != 0 {
		t.Errorf("ilk satır yukarı taşınamamalı: %q, satır %d", strings.Join(got, "|"), r)
	}
	if got, r := moveLine(l, 2, 1); strings.Join(got, "|") != "bir|iki|üç" || r != 2 {
		t.Errorf("son satır aşağı taşınamamalı: %q, satır %d", strings.Join(got, "|"), r)
	}
	// özgün dilim değişmemeli
	if strings.Join(l, "|") != "bir|iki|üç" {
		t.Errorf("kaynak dilim değişti: %q", strings.Join(l, "|"))
	}
}

func TestListeDevami(t *testing.T) {
	kontrol := []struct {
		satır, işaret string
		boş           bool
	}{
		{"- madde", "- ", false},
		{"  * madde", "  * ", false},
		{"3. üç", "4. ", false},
		{"2) iki", "3) ", false},
		{"- [x] bitti", "- [ ] ", false},
		{"> alıntı", "> ", false},
		{"- ", "", true},
		{"1. ", "", true},
		{"düz metin", "", false},
	}
	for _, k := range kontrol {
		işaret, boş := nextMarker(k.satır)
		if işaret != k.işaret || boş != k.boş {
			t.Errorf("nextMarker(%q) = (%q, %v), beklenen (%q, %v)", k.satır, işaret, boş, k.işaret, k.boş)
		}
	}
}

func TestAramaVeKonum(t *testing.T) {
	metin := "elma\narmut Elma\nerik"
	if i := findFrom(metin, "elma", 0, false); i != 0 {
		t.Errorf("ilk eşleşme = %d, beklenen 0", i)
	}
	if i := findFrom(metin, "elma", 4, false); i != 11 {
		t.Errorf("harf duyarsız ikinci eşleşme = %d, beklenen 11", i)
	}
	if i := findFrom(metin, "elma", 12, false); i != 0 {
		t.Errorf("sona gelince başa sarmalı, %d geldi", i)
	}
	if i := findFrom(metin, "elma", 11, true); i != 0 {
		t.Errorf("geri arama = %d, beklenen 0", i)
	}
	if i := findFrom(metin, "yok", 0, false); i != -1 {
		t.Errorf("bulunmayan metin = %d, beklenen -1", i)
	}
	if r, c := offsetToRowCol(metin, 11); r != 1 || c != 6 {
		t.Errorf("offsetToRowCol(11) = (%d,%d), beklenen (1,6)", r, c)
	}
	if r, c := offsetToRowCol(metin, 0); r != 0 || c != 0 {
		t.Errorf("offsetToRowCol(0) = (%d,%d), beklenen (0,0)", r, c)
	}
}

func TestBosBelgeCokmez(t *testing.T) {
	m := model{}
	m.blocks = blocksOf(t, "")
	if got := m.srcToOut(0); got != 0 {
		t.Errorf("boş belgede srcToOut(0) = %d, beklenen 0", got)
	}
	if got := m.outToSrc(5); got != 0 {
		t.Errorf("boş belgede outToSrc(5) = %d, beklenen 0", got)
	}
}
