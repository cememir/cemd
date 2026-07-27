// cemd — cross-platform terminal Markdown editor with live preview.
// Single static binary; runs on Linux, macOS and Windows.
package main

import (
	"fmt"
	"os"
	"regexp"
	"strings"

	"github.com/charmbracelet/bubbles/textarea"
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

type model struct {
	ta        textarea.Model
	vp        viewport.Model
	renderer  *glamour.TermRenderer
	filename  string
	lastValue string
	blocks    []block
	cache     map[string]string // blok kaynağı → render edilmiş çıktı
	lastLine  int               // imlecin son bilinen satırı (senkron tetiklemek için)
	lastY     int               // önizlemenin son bilinen kaydırma konumu
	width     int
	height    int
	mode      mode
	focus     focus
	status    string
	dirty     bool
	showHelp  bool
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

	m := model{
		ta:       ta,
		vp:       vp,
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
	listRe    = regexp.MustCompile(`^\s*([-*+]|\d+[.)])\s`)
	fenceRe   = regexp.MustCompile("^(```|~~~)")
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
		switch msg.String() {
		case "ctrl+c", "ctrl+q":
			return m, tea.Quit
		case "ctrl+s":
			m.save()
			return m, nil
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
		m.ta, cmd = m.ta.Update(msg)
		cmds = append(cmds, cmd)
		if m.ta.Value() != m.lastValue {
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

	// status
	hints := "Ctrl+S kaydet · Ctrl+E görünüm · Tab odak · Ctrl+G yardım · Ctrl+Q çık"
	status := statusStyle.Render(" " + m.status + "  ") + statusStyle.Render(strings.Repeat(" ", max(0, m.width-lipgloss.Width(m.status)-lipgloss.Width(hints)-4))) + statusStyle.Render(hints+" ")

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
		"  Ctrl+S     dosyayı kaydet\n" +
		"  Ctrl+E     görünüm değiştir (bölünmüş / düzenle / önizleme)\n" +
		"  Tab        bölünmüş modda odak (editör ↔ önizleme kaydırma)\n" +
		"  Ctrl+G/F1  bu yardımı aç/kapat\n" +
		"  Ctrl+Q     çık\n\n" +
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
