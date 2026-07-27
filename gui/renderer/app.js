"use strict";
/* cemd GUI renderer — canlı Markdown önizleme + mermaid + animasyonlu SVG */
const $ = (id) => document.getElementById(id);
const editor = $("editor"), preview = $("preview");
let curPath = null, fileName = "adsız.md", dirty = false;

/* mermaid başlat (tema uyumlu) */
function mermaidTheme() {
  const dark = (document.documentElement.getAttribute("data-theme") === "dark") ||
    (!document.documentElement.getAttribute("data-theme") && matchMedia("(prefers-color-scheme:dark)").matches);
  return dark ? "dark" : "default";
}
mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: mermaidTheme() });

/* marked: ```mermaid bloklarını <pre class="mermaid"> yap */
const renderer = new marked.Renderer();
const origCode = renderer.code.bind(renderer);
renderer.code = function (code, infostring) {
  const lang = (infostring || "").trim().split(/\s+/)[0];
  const text = typeof code === "object" ? code.text : code; // marked v14 obje geçebilir
  const info = typeof code === "object" ? code.lang : lang;
  if ((info || lang) === "mermaid") return '<pre class="mermaid">' + (text || "").replace(/</g, "&lt;") + "</pre>";
  return origCode(code, infostring);
};
marked.setOptions({ renderer, breaks: true, gfm: true });

/* DOMPurify: SVG + SMIL animasyon etiketlerine izin ver (animasyonlu SVG için) */
const PURIFY = {
  USE_PROFILES: { html: true, svg: true, svgFilters: true, mathMl: true },
  ADD_TAGS: ["animate", "animateTransform", "animateMotion", "set", "use", "foreignObject"],
  ADD_ATTR: ["dur", "repeatCount", "begin", "end", "from", "to", "by", "values", "keyTimes",
    "attributeName", "attributeType", "type", "calcMode", "additive", "accumulate", "path",
    "rotate", "keySplines", "restart", "fill", "class", "id", "style", "transform"],
};

let mid = 0;
async function render() {
  const html = DOMPurify.sanitize(marked.parse(editor.value), PURIFY);
  preview.innerHTML = html;
  // mermaid diyagramlarını çiz
  const blocks = preview.querySelectorAll("pre.mermaid");
  if (blocks.length) {
    mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: mermaidTheme() });
    try { await mermaid.run({ nodes: blocks }); } catch (e) { /* hatalı diyagram: metin kalır */ }
  }
  updateStatus();
}
function updateStatus() {
  const v = editor.value;
  $("stWords").textContent = (v.trim().match(/\S+/g) || []).length + " kelime";
  $("stLines").textContent = v.split("\n").length + " satır";
  $("stState").textContent = dirty ? "● kaydedilmedi" : "kaydedildi";
  $("fname").innerHTML = (dirty ? '<span class="dot">● </span>' : "") + fileName;
  document.title = (dirty ? "● " : "") + fileName + " — cemd";
}
let t;
function schedule() { dirty = true; clearTimeout(t); t = setTimeout(render, 150); updateStatus(); }
editor.addEventListener("input", schedule);

/* ── Dosya işlemleri (Electron varsa native; yoksa web/Android yedeği) ── */
const isElectron = typeof window.cemd !== "undefined";
let webInput; // web/Android dosya seçici

function loadFile({ path, content }) { curPath = path; fileName = String(path).split(/[\\/]/).pop(); editor.value = content; dirty = false; render(); }

async function doOpen() {
  if (isElectron) { const r = await window.cemd.openDialog(); if (r) loadFile(r); return; }
  if (!webInput) {
    webInput = document.createElement("input"); webInput.type = "file";
    webInput.accept = ".md,.markdown,.mkd,.txt"; webInput.style.display = "none";
    webInput.addEventListener("change", (e) => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => loadFile({ path: f.name, content: r.result }); r.readAsText(f);
    });
    document.body.appendChild(webInput);
  }
  webInput.value = ""; webInput.click();
}
async function doSave() {
  if (isElectron) { if (!curPath) return doSaveAs(); await window.cemd.write(curPath, editor.value); dirty = false; updateStatus(); return; }
  return doSaveAs();
}
async function doSaveAs() {
  if (isElectron) { const p = await window.cemd.saveAs(editor.value); if (p) { curPath = p; fileName = p.split(/[\\/]/).pop(); dirty = false; updateStatus(); } return; }
  // web/Android: File System Access API varsa yerinde kaydet, yoksa indir
  if (window.showSaveFilePicker) {
    try {
      const h = await window.showSaveFilePicker({ suggestedName: fileName, types: [{ description: "Markdown", accept: { "text/markdown": [".md"] } }] });
      const w = await h.createWritable(); await w.write(editor.value); await w.close();
      fileName = h.name; dirty = false; updateStatus(); return;
    } catch (e) { if (e.name === "AbortError") return; }
  }
  const blob = new Blob([editor.value], { type: "text/markdown" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fileName; a.click();
  dirty = false; updateStatus();
}
function doNew() {
  if (dirty && !confirm("Kaydedilmemiş değişiklikler var. Yeni dosya açılsın mı?")) return;
  curPath = null; fileName = "adsız.md"; editor.value = ""; dirty = false; render(); editor.focus();
}

/* ── Biçimlendirme ── */
function wrap(a, b) { b = b ?? a; const s = editor.selectionStart, e = editor.selectionEnd, v = editor.value;
  editor.value = v.slice(0, s) + a + v.slice(s, e) + b + v.slice(e);
  editor.selectionStart = s + a.length; editor.selectionEnd = e + a.length; editor.focus(); schedule(); }
function prefix(p) { const s = editor.selectionStart, v = editor.value, ls = v.lastIndexOf("\n", s - 1) + 1;
  editor.value = v.slice(0, ls) + p + v.slice(ls); editor.selectionStart = editor.selectionEnd = s + p.length; editor.focus(); schedule(); }
function insert(txt) { const s = editor.selectionStart, v = editor.value;
  editor.value = v.slice(0, s) + txt + v.slice(s); editor.selectionStart = editor.selectionEnd = s + txt.length; editor.focus(); schedule(); }
const fmt = {
  bold: () => wrap("**"), italic: () => wrap("*"), code: () => wrap("`"),
  h: () => prefix("## "), quote: () => prefix("> "), ul: () => prefix("- "),
  link: () => wrap("[", "](https://)"),
  mermaid: () => insert("\n```mermaid\ngraph TD;\n  A[Başla] --> B{Karar};\n  B -->|Evet| C[Tamam];\n  B -->|Hayır| A;\n```\n"),
};

/* ── Görünüm / tema ── */
const modes = ["split", "edit", "view"], labels = { split: "Bölünmüş", edit: "Düzenle", view: "Önizleme" };
function setMode(m) { document.body.dataset.mode = m; $("modeBtn").textContent = labels[m]; localStorage.setItem("cemd:mode", m); }
function cycleMode() { setMode(modes[(modes.indexOf(document.body.dataset.mode) + 1) % 3]); }
function toggleTheme() {
  const r = document.documentElement, cur = r.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
  const n = cur === "dark" ? "light" : "dark"; r.setAttribute("data-theme", n); localStorage.setItem("cemd:theme", n); render();
}

/* ── Olaylar ── */
document.querySelector(".toolbar").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.fmt) return fmt[b.dataset.fmt]?.();
  const a = b.dataset.act;
  if (a === "new") doNew(); else if (a === "open") doOpen(); else if (a === "save") doSave();
  else if (a === "mode") cycleMode(); else if (a === "theme") toggleTheme();
});
editor.addEventListener("keydown", (e) => {
  if (e.key === "Tab") { e.preventDefault(); insert("  "); }
});
document.addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const k = e.key.toLowerCase();
  if (k === "s") { e.preventDefault(); e.shiftKey ? doSaveAs() : doSave(); }
  else if (k === "o") { e.preventDefault(); doOpen(); }
  else if (k === "n") { e.preventDefault(); doNew(); }
  else if (k === "b") { e.preventDefault(); fmt.bold(); }
  else if (k === "i") { e.preventDefault(); fmt.italic(); }
  else if (k === "d") { e.preventDefault(); toggleTheme(); }
  else if (k === "1") { e.preventDefault(); setMode("split"); }
  else if (k === "2") { e.preventDefault(); setMode("edit"); }
  else if (k === "3") { e.preventDefault(); setMode("view"); }
});

/* ana süreçten (yalnızca Electron) */
if (isElectron) {
  window.cemd.onOpen((data) => loadFile(data));
  window.cemd.onMenu((action) => {
    if (action === "new") doNew(); else if (action === "open") doOpen(); else if (action === "save") doSave();
    else if (action === "saveas") doSaveAs(); else if (action === "theme") toggleTheme();
    else if (action.startsWith("mode:")) setMode(action.slice(5));
  });
}

/* başlangıç */
(function init() {
  const th = localStorage.getItem("cemd:theme"); if (th) document.documentElement.setAttribute("data-theme", th);
  const md = localStorage.getItem("cemd:mode"); if (md) setMode(md);
  editor.value = "# Merhaba 👋\n\ncemd — canlı önizlemeli Markdown editörü.\n\n## Mermaid diyagramı\n\n```mermaid\ngraph LR;\n  A[Yaz] --> B[Önizle];\n  B --> C{Beğendin mi?};\n  C -->|Evet| D[Kaydet];\n  C -->|Hayır| A;\n```\n\n## Animasyonlu SVG\n\n<svg width=\"120\" height=\"120\" viewBox=\"0 0 120 120\">\n  <circle cx=\"60\" cy=\"60\" r=\"20\" fill=\"#8b83ff\">\n    <animate attributeName=\"r\" values=\"20;45;20\" dur=\"2s\" repeatCount=\"indefinite\"/>\n    <animate attributeName=\"opacity\" values=\"1;.3;1\" dur=\"2s\" repeatCount=\"indefinite\"/>\n  </circle>\n</svg>\n\n- Liste, **kalın**, *italik*, `kod`\n- Tablo, alıntı, bağlantı desteği\n";
  render();
})();
