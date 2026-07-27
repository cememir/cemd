// cemd — cross-platform terminal Markdown editor with live preview.
// Single static binary; runs on Linux, macOS and Windows.
package main

import (
	"fmt"
	"os"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/charmbracelet/bubbles/textarea"
	"github.com/charmbracelet/bubbles/textinput"
	"github.com/charmbracelet/bubbles/viewport"
	tea "github.com/charmbracelet/bubbletea"
	"github.com/charmbracelet/glamour"
	"github.com/charmbracelet/lipgloss"
)

// version derleme sırasında ldflags ile ayarlanır: -X main.version=<etiket>
var version = "dev"

type mode int

const (
	modeSplit mode = iota
	modeEdit
	modePreview
)

type focus int

const (
	focusEditor focus = iota
	focusPreview
)

// block, kaynak metindeki bir Markdown bloğunun render edilmiş çıktıdaki
// karşılığını tutar. İki pano arasındaki satır eşlemesi bu tabloya dayanır.
type block struct {
	srcStart int // 0 tabanlı ilk kaynak satırı
	srcEnd   int // 0 tabanlı son kaynak satırı (dahil)
	outStart int // render edilmiş çıktıdaki ilk satır
	outLines int // render edilmiş satır sayısı
	src      string
}

// istem türü: alt satırdaki tek satırlık giriş neyi soruyor
type prompt int

const (
	promptNone prompt = iota
	promptFind
	promptOpen
	promptSaveAs
)

type model struct {
	ta        textarea.Model
	vp        viewport.Model
	ti        textinput.Model // alt satır istemi (ara / aç / farklı kaydet)
	renderer  *glamour.TermRenderer
	filename  string
	lastValue string
	blocks    []block
	cache     map[string]string // blok kaynağı → render edilmiş çıktı
	lastLine  int               // imlecin son bilinen satırı (senkron tetiklemek için)
	lastY     int               // önizlemenin son bilinen kaydırma konumu
	undo      []string          // geri al yığını (belge anlık görüntüleri)
	redo      []string
	lastSnap  time.Time // aynı yazma serisini tek adımda toplamak için
	prompt    prompt
	arama     string // son aranan metin (Ctrl+N / Ctrl+P ile sürdürülür)
	width     int
	height    int
	mode      mode
	focus     focus
	status    string
	dirty     bool
	showHelp  bool
}

/* ── Geri / ileri al ── */

// pushUndo değişiklik öncesi durumu yığına koyar. Hızlı ardışık tuş vuruşları
// tek adımda toplanır (her karakter ayrı bir geri alma adımı olmasın).
func (m *model) pushUndo(önce string) {
	now := time.Now()
	if n := len(m.undo); n > 0 && m.undo[n-1] == önce {
		m.lastSnap = now
		return
	}
	if now.Sub(m.lastSnap) < 700*time.Millisecond && len(m.undo) > 0 {
		m.lastSnap = now // aynı yazma serisi: yeni adım açma
		return
	}
	m.undo = append(m.undo, önce)
	if len(m.undo) > 300 {
		m.undo = m.undo[1:]
	}
	m.redo = nil
	m.lastSnap = now
}

func (m *model) undoDo() {
	if len(m.undo) == 0 {
		m.status = "geri alınacak değişiklik yok"
		return
	}
	m.redo = append(m.redo, m.ta.Value())
	v := m.undo[len(m.undo)-1]
	m.undo = m.undo[:len(m.undo)-1]
	m.setValue(v)
	m.status = "geri alındı"
}

func (m *model) redoDo() {
	if len(m.redo) == 0 {
		m.status = "ileri alınacak değişiklik yok"
		return
	}
	m.undo = append(m.undo, m.ta.Value())
	v := m.redo[len(m.redo)-1]
	m.redo = m.redo[:len(m.redo)-1]
	m.setValue(v)
	m.status = "ileri alındı"
}

// setValue içeriği değiştirir ve önizlemeyi tazeler (imleç sona gider).
func (m *model) setValue(v string) {
	m.ta.SetValue(v)
	m.dirty = true
	m.renderPreview()
	m.lastLine = m.ta.Line()
	m.syncPreviewToCursor()
}

// gotoRowCol imleci verilen satır/sütuna taşır.
func (m *model) gotoRowCol(r, c int) {
	for d := r - m.ta.Line(); d > 0; d-- {
		m.ta.CursorDown()
	}
	for d := r - m.ta.Line(); d < 0; d++ {
		m.ta.CursorUp()
	}
	m.ta.CursorStart()
	m.ta.SetCursor(c)
	m.lastLine = m.ta.Line()
	m.syncPreviewToCursor()
}

/* ── Satır işlemleri (model üzerinde) ── */
func (m *model) lineOp(op func([]string, int) ([]string, int)) {
	önce := m.ta.Value()
	lines := strings.Split(önce, "\n")
	r := m.ta.Line()
	yeni, hedef := op(lines, r)
	m.pushUndo(önce)
	m.setValue(strings.Join(yeni, "\n"))
	m.gotoRowCol(hedef, 0)
}

/* ── Alt satır istemi ── */
func (m *model) openPrompt(p prompt, etiket, başlangıç string) tea.Cmd {
	m.prompt = p
	m.ti.Prompt = etiket
	m.ti.SetValue(başlangıç)
	m.ti.CursorEnd()
	m.ti.Width = max(10, m.width-len(etiket)-4)
	return m.ti.Focus()
}

func (m *model) runPrompt() {
	v := strings.TrimSpace(m.ti.Value())
	p := m.prompt
	m.prompt = promptNone
	m.ti.Blur()
	switch p {
	case promptFind:
		m.arama = v
		m.ara(false)
	case promptOpen:
		if v == "" {
			return
		}
		data, err := os.ReadFile(v)
		if err != nil {
			m.status = "açılamadı: " + err.Error()
			return
		}
		m.pushUndo(m.ta.Value())
		m.filename = v
		m.setValue(string(data))
		m.dirty = false
		m.status = "açıldı: " + v
	case promptSaveAs:
		if v == "" {
			return
		}
		m.filename = v
		m.save()
	}
}

/* ── Arama ── */
func (m *model) ara(geri bool) {
	if m.arama == "" {
		return
	}
	v := m.ta.Value()
	lines := strings.Split(v, "\n")
	off := 0
	for i := 0; i < m.ta.Line() && i < len(lines); i++ {
		off += len(lines[i]) + 1
	}
	off += len(m.arama) // mevcut eşleşmeyi atla
	i := findFrom(v, m.arama, off, geri)
	if i < 0 {
		m.status = "bulunamadı: " + m.arama
		return
	}
	r, c := offsetToRowCol(v, i)
	m.gotoRowCol(r, c)
	m.status = fmt.Sprintf("bulundu: %s (satır %d)", m.arama, r+1)
}

var (
	titleStyle  = lipgloss.NewStyle().Bold(true).Foreground(lipgloss.Color("#8b83ff"))
	statusStyle = lipgloss.NewStyle().Foreground(lipgloss.Color("245"))
	dirtyStyle  = lipgloss.NewStyle().Foreground(lipgloss.Color("#8b83ff")).Bold(true)
	paneBorder  = lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).BorderForeground(lipgloss.Color("240"))
	activeBrdr  = lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).BorderForeground(lipgloss.Color("#8b83ff"))
)

func initialModel(filename string) model {
	ta := textarea.New()
	ta.Placeholder = "# Markdown yaz…"
	ta.Focus()
	ta.ShowLineNumbers = true
	ta.CharLimit = 0
	ta.Prompt = ""

	vp := viewport.New(0, 0)

	ti := textinput.New()
	ti.Prompt = ""
	ti.CharLimit = 0

	m := model{
		ta:       ta,
		vp:       vp,
		ti:       ti,
		filename: filename,
		mode:     modeSplit,
		focus:    focusEditor,
		status:   "hazır",
	}
	if filename != "" {
		if data, err := os.ReadFile(filename); err == nil {
			ta.SetValue(string(data))
			m.ta = ta
			m.status = "açıldı: " + filename
		} else {
			m.status = "yeni dosya: " + filename
		}
	}
	return m
}

func (m model) Init() tea.Cmd { return textarea.Blink }

func (m *model) buildRenderer() {
	w := m.paneWidth() - 2
	if w < 10 {
		w = 10
	}
	r, err := glamour.NewTermRenderer(glamour.WithAutoStyle(), glamour.WithWordWrap(w))
	if err == nil {
		m.renderer = r
	}
	m.cache = map[string]string{} // genişlik değişti, önbellek geçersiz
}

var (
	listRe     = regexp.MustCompile(`^\s*([-*+]|\d+[.)])\s`)
	fenceRe    = regexp.MustCompile("^(```|~~~)")
	linkDefRe  = regexp.MustCompile(`^\s*\[[^\]]+\]:\s`)
	htmlOpenRe = regexp.MustCompile(`^\s*<([a-zA-Z][\w-]*)([\s>]|$)`)
)

// kapanış etiketi olmayan HTML etiketleri — bunlar için blok birleştirme yapılmaz
var voidTags = map[string]bool{
	"area": true, "base": true, "br": true, "col": true, "embed": true, "hr": true,
	"img": true, "input": true, "link": true, "meta": true, "param": true,
	"source": true, "track": true, "wbr": true,
}

func containsTag(lines []string, tag string) bool {
	for _, l := range lines {
		if strings.Contains(strings.ToLower(l), tag) {
			return true
		}
	}
	return false
}

// mergeHTML, içinde boş satır bulunan ham HTML/SVG bloklarını kapanış etiketine
// kadar tek blokta toplar. Aksi halde <svg> parçalara bölünüp ayrı ayrı render
// edilir ve animasyonlar bozulur.
func mergeHTML(bs []block, lines []string) []block {
	for k := 0; k < len(bs); k++ {
		mm := htmlOpenRe.FindStringSubmatch(lines[bs[k].srcStart])
		if mm == nil || voidTags[strings.ToLower(mm[1])] {
			continue
		}
		closeTag := "</" + strings.ToLower(mm[1])
		if containsTag(lines[bs[k].srcStart:bs[k].srcEnd+1], closeTag) {
			continue
		}
		j := -1
		for i := bs[k].srcEnd + 1; i < len(lines); i++ {
			if strings.Contains(strings.ToLower(lines[i]), closeTag) {
				j = i
				break
			}
		}
		if j < 0 {
			continue // kapanış yok: olduğu gibi bırak
		}
		bs[k].srcEnd = j
		bs[k].src = strings.Join(lines[bs[k].srcStart:j+1], "\n")
		n := k + 1
		for n < len(bs) && bs[n].srcEnd <= j {
			n++
		}
		bs = append(bs[:k+1], bs[n:]...)
	}
	return bs
}

/* ── Satır işlemleri ve liste devamı (saf fonksiyonlar) ── */

// duplicateLine r satırını hemen altına kopyalar.
func duplicateLine(lines []string, r int) []string {
	if r < 0 || r >= len(lines) {
		return lines
	}
	out := make([]string, 0, len(lines)+1)
	out = append(out, lines[:r+1]...)
	out = append(out, lines[r])
	return append(out, lines[r+1:]...)
}

// deleteLine r satırını siler; son satır silinirse boş belge kalır.
func deleteLine(lines []string, r int) []string {
	if r < 0 || r >= len(lines) {
		return lines
	}
	if len(lines) == 1 {
		return []string{""}
	}
	out := make([]string, 0, len(lines)-1)
	out = append(out, lines[:r]...)
	return append(out, lines[r+1:]...)
}

// moveLine r satırını yön kadar kaydırır ve yeni satır numarasını döndürür.
func moveLine(lines []string, r, yön int) ([]string, int) {
	h := r + yön
	if r < 0 || r >= len(lines) || h < 0 || h >= len(lines) {
		return lines, r
	}
	out := append([]string(nil), lines...)
	out[r], out[h] = out[h], out[r]
	return out, h
}

var maddeRe = regexp.MustCompile(`^(\s*)(?:([-*+])\s+(\[[ xX]\]\s+)?|(\d+)([.)])\s+|(>)\s?)`)

// nextMarker satırdaki liste/alıntı işaretine göre bir sonraki satırın işaretini verir.
// boş=true ise madde boştur ve Enter işareti silmelidir.
func nextMarker(line string) (işaret string, boş bool) {
	m := maddeRe.FindStringSubmatch(line)
	if m == nil {
		return "", false
	}
	if strings.TrimSpace(line) == strings.TrimSpace(m[0]) {
		return "", true
	}
	switch {
	case m[4] != "": // numaralı liste: sayacı artır
		n, _ := strconv.Atoi(m[4])
		return m[1] + strconv.Itoa(n+1) + m[5] + " ", false
	case m[3] != "": // görev listesi: yeni kutu boş açılır
		return m[1] + m[2] + " [ ] ", false
	default:
		return m[0], false
	}
}

// findFrom aranan metni from konumundan itibaren arar, sona gelince başa sarar.
// Dönen değer bayt konumu, bulunamazsa -1.
func findFrom(metin, aranan string, from int, geri bool) int {
	if aranan == "" {
		return -1
	}
	m, a := strings.ToLower(metin), strings.ToLower(aranan)
	if geri {
		if from > 0 {
			if i := strings.LastIndex(m[:from], a); i >= 0 {
				return i
			}
		}
		return strings.LastIndex(m, a)
	}
	if from <= len(m) {
		if i := strings.Index(m[from:], a); i >= 0 {
			return from + i
		}
	}
	return strings.Index(m, a)
}

// offsetToRowCol bayt konumunu satır/sütun (0 tabanlı) değerine çevirir.
func offsetToRowCol(metin string, off int) (int, int) {
	if off < 0 {
		off = 0
	}
	if off > len(metin) {
		off = len(metin)
	}
	r := strings.Count(metin[:off], "\n")
	c := off - (strings.LastIndex(metin[:off], "\n") + 1)
	return r, len([]rune(metin[off-c : off]))
}

// linkDefs belgedeki bağlantı tanımlarını toplar. Bloklar ayrı ayrı render
// edildiği için tanımlar her bloğun sonuna eklenir, yoksa `[metin][ref]`
// biçimindeki bağlantılar çözülemez.
func linkDefs(lines []string) string {
	var defs []string
	for _, l := range lines {
		if linkDefRe.MatchString(l) {
			defs = append(defs, l)
		}
	}
	return strings.Join(defs, "\n")
}

// onlyLinkDefs blok yalnızca bağlantı tanımlarından oluşuyorsa true döner;
// bu bloklar çıktıya yazılmaz (kaynakta görünür, render'da görünmez).
func onlyLinkDefs(src string) bool {
	for _, l := range strings.Split(src, "\n") {
		if strings.TrimSpace(l) != "" && !linkDefRe.MatchString(l) {
			return false
		}
	}
	return true
}

// fencePrefix satır bir kod çiti başlatıyorsa çit işaretini döndürür.
func fencePrefix(line string) string {
	return fenceRe.FindString(strings.TrimSpace(line))
}

// splitBlocks kaynağı üst düzey Markdown bloklarına ayırır. Kod çitleri bütün
// kalır; boş satırla ayrılmış ardışık liste blokları birleştirilir (numaralı
// listenin sayacı bölünmesin diye).
func splitBlocks(lines []string) []block {
	var bs []block
	for i := 0; i < len(lines); {
		for i < len(lines) && strings.TrimSpace(lines[i]) == "" {
			i++
		}
		if i >= len(lines) {
			break
		}
		start := i
		if f := fencePrefix(lines[i]); f != "" {
			for i++; i < len(lines) && fencePrefix(lines[i]) != f; i++ {
			}
			if i < len(lines) {
				i++ // kapanış çiti
			}
		} else {
			for i < len(lines) && strings.TrimSpace(lines[i]) != "" {
				i++
			}
		}
		bs = append(bs, block{srcStart: start, srcEnd: i - 1, src: strings.Join(lines[start:i], "\n")})
	}

	var out []block
	for _, b := range bs {
		if n := len(out); n > 0 {
			prev := &out[n-1]
			// tek boş satırla ayrılmış iki liste bloğu → tek blok
			if b.srcStart-prev.srcEnd == 2 && listRe.MatchString(lines[prev.srcStart]) && listRe.MatchString(lines[b.srcStart]) {
				prev.srcEnd = b.srcEnd
				prev.src = strings.Join(lines[prev.srcStart:b.srcEnd+1], "\n")
				continue
			}
		}
		out = append(out, b)
	}
	return mergeHTML(out, lines)
}

// renderBlock tek bir bloğu render eder; sonuç blok kaynağına göre önbelleklenir,
// böylece yazarken yalnızca değişen blok yeniden render edilir.
func (m *model) renderBlock(src, defs string) string {
	key := defs + "\x00" + src
	if v, ok := m.cache[key]; ok {
		return v
	}
	in := src
	if defs != "" {
		in = src + "\n\n" + defs
	}
	out := src
	if m.renderer != nil {
		if s, err := m.renderer.Render(in); err == nil {
			out = strings.Trim(s, "\n")
		}
	}
	if m.cache == nil || len(m.cache) > 512 {
		m.cache = map[string]string{}
	}
	m.cache[key] = out
	return out
}

func (m model) paneWidth() int {
	if m.mode == modeSplit {
		return (m.width - 4) / 2
	}
	return m.width - 2
}

func (m *model) renderPreview() {
	src := m.ta.Value()
	lines := strings.Split(src, "\n")
	all := splitBlocks(lines)
	defs := linkDefs(lines)
	var bs []block
	var sb strings.Builder
	line := 0
	for _, b := range all {
		if onlyLinkDefs(b.src) {
			continue // tanım blokları render edilmez
		}
		r := m.renderBlock(b.src, defs)
		n := strings.Count(r, "\n") + 1
		b.outStart, b.outLines = line, n
		bs = append(bs, b)
		sb.WriteString(r)
		sb.WriteString("\n\n") // bloklar arası boşluk
		line += n + 1
	}
	m.blocks = bs
	m.vp.SetContent(sb.String())
	m.lastValue = src
}

// srcToOut kaynak satırının render edilmiş çıktıdaki karşılığını verir.
func (m model) srcToOut(line int) int {
	if len(m.blocks) == 0 {
		return 0
	}
	for _, b := range m.blocks {
		if line > b.srcEnd {
			continue
		}
		if line < b.srcStart {
			return b.outStart // bloklar arası boşluk → sonraki bloğun başı
		}
		frac := float64(line-b.srcStart) / float64(b.srcEnd-b.srcStart+1)
		return b.outStart + int(frac*float64(b.outLines))
	}
	last := m.blocks[len(m.blocks)-1]
	return last.outStart + last.outLines
}

// outToSrc render edilmiş çıktıdaki satırın kaynaktaki karşılığını verir.
func (m model) outToSrc(out int) int {
	if len(m.blocks) == 0 {
		return 0
	}
	for _, b := range m.blocks {
		if out >= b.outStart+b.outLines {
			continue
		}
		if out < b.outStart {
			return b.srcStart
		}
		frac := float64(out-b.outStart) / float64(b.outLines)
		return b.srcStart + int(frac*float64(b.srcEnd-b.srcStart+1))
	}
	return m.blocks[len(m.blocks)-1].srcEnd
}

// syncPreviewToCursor imlecin bulunduğu satırın karşılığını önizlemede görünür tutar.
func (m *model) syncPreviewToCursor() {
	if m.mode != modeSplit || len(m.blocks) == 0 || m.vp.Height < 3 {
		return
	}
	target, top, h := m.srcToOut(m.ta.Line()), m.vp.YOffset, m.vp.Height
	if target < top+1 || target > top+h-2 {
		m.vp.SetYOffset(target - h/3)
	}
}

// syncCursorToPreview önizlemede kaydırılan satırın kaynaktaki karşılığına imleci taşır.
func (m *model) syncCursorToPreview() {
	if m.mode != modeSplit || len(m.blocks) == 0 {
		return
	}
	delta := m.outToSrc(m.vp.YOffset) - m.ta.Line()
	for ; delta > 0; delta-- {
		m.ta.CursorDown()
	}
	for ; delta < 0; delta++ {
		m.ta.CursorUp()
	}
	m.lastLine = m.ta.Line()
}

func (m *model) resize() {
	if m.width == 0 || m.height == 0 {
		return
	}
	bodyH := m.height - 4 // title + status + borders
	if bodyH < 3 {
		bodyH = 3
	}
	pw := m.paneWidth()
	m.ta.SetWidth(pw)
	m.ta.SetHeight(bodyH)
	m.vp.Width = pw
	m.vp.Height = bodyH
	m.buildRenderer()
	m.renderPreview()
}

func (m model) Update(msg tea.Msg) (tea.Model, tea.Cmd) {
	var cmds []tea.Cmd
	switch msg := msg.(type) {
	case tea.WindowSizeMsg:
		m.width, m.height = msg.Width, msg.Height
		m.resize()
		return m, nil

	case tea.KeyMsg:
		// Alt satır istemi açıkken tuşlar oraya gider
		if m.prompt != promptNone {
			switch msg.String() {
			case "esc", "ctrl+c":
				m.prompt = promptNone
				m.ti.Blur()
				return m, nil
			case "enter":
				m.runPrompt()
				return m, nil
			}
			var cmd tea.Cmd
			m.ti, cmd = m.ti.Update(msg)
			return m, cmd
		}

		switch msg.String() {
		case "ctrl+c", "ctrl+q":
			return m, tea.Quit
		case "ctrl+s":
			m.save()
			return m, nil
		case "ctrl+z":
			m.undoDo()
			return m, nil
		case "ctrl+y":
			m.redoDo()
			return m, nil
		case "ctrl+f":
			return m, m.openPrompt(promptFind, "ara: ", m.arama)
		case "ctrl+o":
			return m, m.openPrompt(promptOpen, "aç: ", m.filename)
		case "f2":
			return m, m.openPrompt(promptSaveAs, "farklı kaydet: ", m.filename)
		case "ctrl+n":
			m.ara(false)
			return m, nil
		case "ctrl+p":
			m.ara(true)
			return m, nil
		case "ctrl+d":
			m.lineOp(func(l []string, r int) ([]string, int) { return duplicateLine(l, r), r + 1 })
			m.status = "satır çoğaltıldı"
			return m, nil
		case "ctrl+k":
			m.lineOp(func(l []string, r int) ([]string, int) {
				out := deleteLine(l, r)
				return out, min(r, len(out)-1)
			})
			m.status = "satır silindi"
			return m, nil
		case "alt+up":
			m.lineOp(func(l []string, r int) ([]string, int) { return moveLine(l, r, -1) })
			return m, nil
		case "alt+down":
			m.lineOp(func(l []string, r int) ([]string, int) { return moveLine(l, r, 1) })
			return m, nil
		case "enter":
			// liste / alıntı maddesini sürdür
			if m.focus == focusEditor && m.mode != modePreview {
				lines := strings.Split(m.ta.Value(), "\n")
				r := m.ta.Line()
				if r < len(lines) {
					işaret, boş := nextMarker(lines[r])
					if boş {
						m.pushUndo(m.ta.Value())
						lines[r] = ""
						m.setValue(strings.Join(lines, "\n"))
						m.gotoRowCol(r, 0)
						return m, nil
					}
					if işaret != "" {
						m.pushUndo(m.ta.Value())
						m.ta.InsertString("\n" + işaret)
						m.dirty = true
						m.renderPreview()
						m.lastLine = m.ta.Line()
						m.syncPreviewToCursor()
						return m, nil
					}
				}
			}
		case "ctrl+e":
			m.mode = (m.mode + 1) % 3
			if m.mode == modePreview {
				m.focus = focusPreview
				m.ta.Blur()
			} else {
				m.focus = focusEditor
				m.ta.Focus()
			}
			m.resize()
			return m, nil
		case "ctrl+g", "f1":
			m.showHelp = !m.showHelp
			return m, nil
		case "tab":
			if m.mode == modeSplit {
				if m.focus == focusEditor {
					m.focus = focusPreview
					m.ta.Blur()
				} else {
					m.focus = focusEditor
					m.ta.Focus()
				}
			}
			return m, nil
		}

	case tea.MouseMsg:
		// Editör panosunda tekerlek: imleci taşı ki önizleme aynı satıra eşlenebilsin
		// (textarea'nın kendi kaydırma konumu dışarıya açık değil).
		if m.focus == focusEditor && m.mode != modePreview {
			const step = 3
			switch msg.Button {
			case tea.MouseButtonWheelUp:
				for i := 0; i < step; i++ {
					m.ta.CursorUp()
				}
			case tea.MouseButtonWheelDown:
				for i := 0; i < step; i++ {
					m.ta.CursorDown()
				}
			default:
				return m, nil
			}
			m.lastLine = m.ta.Line()
			m.syncPreviewToCursor()
			return m, nil
		}
	}

	// route to focused component
	var cmd tea.Cmd
	if m.focus == focusEditor && m.mode != modePreview {
		önce := m.ta.Value()
		m.ta, cmd = m.ta.Update(msg)
		cmds = append(cmds, cmd)
		if m.ta.Value() != m.lastValue {
			m.pushUndo(önce)
			m.dirty = true
			m.renderPreview()
			m.syncPreviewToCursor()
		}
		if l := m.ta.Line(); l != m.lastLine {
			m.lastLine = l
			m.syncPreviewToCursor()
		}
		m.lastY = m.vp.YOffset
	} else {
		m.vp, cmd = m.vp.Update(msg)
		cmds = append(cmds, cmd)
		if m.vp.YOffset != m.lastY {
			m.lastY = m.vp.YOffset
			m.syncCursorToPreview()
		}
	}
	return m, tea.Batch(cmds...)
}

func (m *model) save() {
	name := m.filename
	if name == "" {
		name = "untitled.md"
		m.filename = name
	}
	if err := os.WriteFile(name, []byte(m.ta.Value()), 0644); err != nil {
		m.status = "KAYDEDİLEMEDİ: " + err.Error()
		return
	}
	m.dirty = false
	m.status = "kaydedildi: " + name
}

func (m model) View() string {
	if m.width == 0 {
		return "yükleniyor…"
	}
	if m.showHelp {
		return m.helpView()
	}

	// title
	name := m.filename
	if name == "" {
		name = "adsız.md"
	}
	dirtyMark := ""
	if m.dirty {
		dirtyMark = dirtyStyle.Render("● ")
	}
	modeNames := map[mode]string{modeSplit: "bölünmüş", modeEdit: "düzenle", modePreview: "önizleme"}
	title := titleStyle.Render(" cemd ") + statusStyle.Render(" "+dirtyMark+name+"  ·  "+modeNames[m.mode])

	// body
	var body string
	editorBox := m.boxStyle(focusEditor).Render(m.ta.View())
	previewBox := m.boxStyle(focusPreview).Render(m.vp.View())
	switch m.mode {
	case modeSplit:
		body = lipgloss.JoinHorizontal(lipgloss.Top, editorBox, previewBox)
	case modeEdit:
		body = editorBox
	case modePreview:
		body = previewBox
	}

	// alt satır: istem açıksa onu, değilse durum + ipuçlarını göster
	if m.prompt != promptNone {
		return title + "\n" + body + "\n" + titleStyle.Render(" ") + m.ti.View()
	}

	v := m.ta.Value()
	kelime := len(strings.Fields(v))
	sol := fmt.Sprintf(" %s  ·  satır %d/%d · %d kelime", m.status, m.ta.Line()+1, m.ta.LineCount(), kelime)
	hints := "Ctrl+G yardım · Ctrl+S kaydet · Ctrl+F ara · Ctrl+Z geri · Ctrl+Q çık"
	boşluk := max(0, m.width-lipgloss.Width(sol)-lipgloss.Width(hints)-2)
	status := statusStyle.Render(sol) + statusStyle.Render(strings.Repeat(" ", boşluk)) + statusStyle.Render(hints+" ")

	return title + "\n" + body + "\n" + status
}

func (m model) boxStyle(f focus) lipgloss.Style {
	if m.mode == modeSplit && m.focus == f {
		return activeBrdr
	}
	if m.mode != modeSplit {
		return paneBorder
	}
	return paneBorder
}

func (m model) helpView() string {
	h := titleStyle.Render("cemd — yardım") + "\n\n" +
		"  DOSYA\n" +
		"  Ctrl+O   dosya aç              Ctrl+S  kaydet\n" +
		"  F2       farklı kaydet         Ctrl+Q  çık\n\n" +
		"  DÜZENLEME\n" +
		"  Ctrl+Z   geri al               Ctrl+Y  ileri al\n" +
		"  Ctrl+D   satırı çoğalt         Ctrl+K  satırı sil\n" +
		"  Alt+↑/↓  satırı taşı           Enter   liste maddesini sürdür\n\n" +
		"  ARAMA\n" +
		"  Ctrl+F   ara                   Ctrl+N  sonraki eşleşme\n" +
		"                                 Ctrl+P  önceki eşleşme\n\n" +
		"  GÖRÜNÜM\n" +
		"  Ctrl+E   bölünmüş / düzenle / önizleme\n" +
		"  Tab      bölünmüş modda odak (editör ↔ önizleme)\n" +
		"  Ctrl+G   bu yardımı aç/kapat\n\n" +
		"  Bölünmüş modda iki pano satır satır eşlenir: hangi panoyu\n" +
		"  kaydırırsan diğeri aynı içeriğe hizalanır.\n\n" +
		"  Kullanım:  cemd [dosya.md]\n\n" +
		statusStyle.Render("  kapatmak için Ctrl+G")
	return lipgloss.Place(m.width, m.height, lipgloss.Center, lipgloss.Center, paneBorder.Padding(1, 3).Render(h))
}

func max(a, b int) int {
	if a > b {
		return a
	}
	return b
}

func main() {
	if len(os.Args) > 1 {
		switch os.Args[1] {
		case "-v", "--version":
			fmt.Println("cemd", version)
			return
		case "-h", "--help":
			fmt.Println("cemd — terminal Markdown editörü (canlı önizleme)\n\nKullanım: cemd [dosya.md]\nTuşlar: Ctrl+S kaydet, Ctrl+E görünüm, Tab odak, Ctrl+G yardım, Ctrl+Q çık")
			return
		}
	}
	var filename string
	if len(os.Args) > 1 {
		filename = os.Args[1]
	}
	p := tea.NewProgram(initialModel(filename), tea.WithAltScreen(), tea.WithMouseCellMotion())
	if _, err := p.Run(); err != nil {
		fmt.Fprintln(os.Stderr, "hata:", err)
		os.Exit(1)
	}
}
