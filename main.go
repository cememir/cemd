// cemd — cross-platform terminal Markdown editor with live preview.
// Single static binary; runs on Linux, macOS and Windows.
package main

import (
	"fmt"
	"os"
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

type model struct {
	ta        textarea.Model
	vp        viewport.Model
	renderer  *glamour.TermRenderer
	filename  string
	lastValue string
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
}

func (m model) paneWidth() int {
	if m.mode == modeSplit {
		return (m.width - 4) / 2
	}
	return m.width - 2
}

func (m *model) renderPreview() {
	src := m.ta.Value()
	out := src
	if m.renderer != nil {
		if s, err := m.renderer.Render(src); err == nil {
			out = s
		}
	}
	m.vp.SetContent(out)
	m.lastValue = src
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
	}

	// route to focused component
	var cmd tea.Cmd
	if m.focus == focusEditor && m.mode != modePreview {
		m.ta, cmd = m.ta.Update(msg)
		cmds = append(cmds, cmd)
		if m.ta.Value() != m.lastValue {
			m.dirty = true
			m.renderPreview()
		}
	} else {
		m.vp, cmd = m.vp.Update(msg)
		cmds = append(cmds, cmd)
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
