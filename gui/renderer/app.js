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
  ADD_TAGS: ["animate", "animateTransform", "animateMotion", "mpath", "set", "use", "foreignObject"],
  ADD_ATTR: ["dur", "repeatCount", "begin", "end", "from", "to", "by", "values", "keyTimes",
    "attributeName", "attributeType", "type", "calcMode", "additive", "accumulate", "path",
    "rotate", "keySplines", "restart", "fill", "class", "id", "style", "transform",
    "href", "xlink:href"],
};

/* ── Blok ayrıştırma ──
   Kaynak, üst düzey Markdown bloklarına bölünür ve her blok ayrı render edilip
   <div class="blk" data-line="N"> içine sarılır. Bu sayede kaynak satır ile
   önizlemedeki karşılığı arasında birebir eşleme kurulabiliyor. */
const listRe = /^\s*([-*+]|\d+[.)])\s/;
const fenceRe = /^(```|~~~)/;
const linkDefRe = /^\s*\[[^\]]+\]:\s/;
const htmlOpenRe = /^\s*<([a-zA-Z][\w-]*)(?:[\s>]|$)/;
const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const fenceOf = (line) => (line.trim().match(fenceRe) || [])[0] || "";

function splitBlocks(lines) {
  const bs = [];
  for (let i = 0; i < lines.length;) {
    while (i < lines.length && !lines[i].trim()) i++;
    if (i >= lines.length) break;
    const start = i, f = fenceOf(lines[i]);
    if (f) {
      for (i++; i < lines.length && fenceOf(lines[i]) !== f; i++);
      if (i < lines.length) i++; // kapanış çiti
    } else {
      while (i < lines.length && lines[i].trim()) i++;
    }
    bs.push({ start, end: i - 1 });
  }
  // tek boş satırla ayrılmış ardışık liste blokları → tek blok
  const out = [];
  for (const b of bs) {
    const p = out[out.length - 1];
    if (p && b.start - p.end === 2 && listRe.test(lines[p.start]) && listRe.test(lines[b.start])) { p.end = b.end; continue; }
    out.push(b);
  }
  // içinde boş satır olan ham HTML/SVG bloklarını kapanış etiketine kadar birleştir;
  // yoksa <svg> parçalara bölünüp ayrı ayrı render edilir ve diyagram/animasyon bozulur
  for (let k = 0; k < out.length; k++) {
    const m = htmlOpenRe.exec(lines[out[k].start]);
    if (!m) continue;
    const tag = m[1].toLowerCase();
    if (VOID_TAGS.has(tag)) continue;
    const close = "</" + tag;
    let has = false;
    for (let i = out[k].start; i <= out[k].end; i++) if (lines[i].toLowerCase().includes(close)) { has = true; break; }
    if (has) continue;
    let j = -1;
    for (let i = out[k].end + 1; i < lines.length; i++) if (lines[i].toLowerCase().includes(close)) { j = i; break; }
    if (j < 0) continue; // kapanış yok: olduğu gibi bırak
    out[k].end = j;
    let n = k + 1;
    while (n < out.length && out[n].end <= j) n++;
    out.splice(k + 1, n - (k + 1));
  }
  return out;
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* Editördeki blok başlarının piksel konumları, gizli bir ayna katmanla ölçülür
   (textarea satır sarması nedeniyle satır × satır-yüksekliği hesabı yanıltır). */
let mirror, tops = [], lastBlocks = [], lastLines = [];
function buildMirror(blocks, lines) {
  if (!mirror) { mirror = document.createElement("div"); mirror.id = "mirror"; document.body.appendChild(mirror); }
  const cs = getComputedStyle(editor);
  for (const p of ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "padding", "tabSize"]) mirror.style[p] = cs[p];
  mirror.style.width = editor.clientWidth + "px";
  let html = "", cur = 0;
  blocks.forEach((b, k) => {
    if (b.start > cur) html += esc(lines.slice(cur, b.start).join("\n")) + "\n";
    html += `<span data-i="${k}">${esc(lines.slice(b.start, b.end + 1).join("\n"))}\n</span>`;
    cur = b.end + 1;
  });
  mirror.innerHTML = html;
  tops = [...mirror.querySelectorAll("span")].map((s) => s.offsetTop);
}

async function render() {
  const lines = editor.value.split("\n");
  const blocks = splitBlocks(lines).filter((b) => {
    // yalnız bağlantı tanımı içeren bloklar görünmez; tanımlar her bloğa eklenir
    for (let i = b.start; i <= b.end; i++) if (lines[i].trim() && !linkDefRe.test(lines[i])) return true;
    return false;
  });
  const defs = lines.filter((l) => linkDefRe.test(l)).join("\n");
  let html = "";
  for (const b of blocks) {
    const src = lines.slice(b.start, b.end + 1).join("\n");
    html += `<div class="blk" data-line="${b.start}">` + marked.parse(defs ? src + "\n\n" + defs : src) + "</div>";
  }
  preview.innerHTML = DOMPurify.sanitize(html, PURIFY);
  // mermaid diyagramlarını çiz
  const diagrams = preview.querySelectorAll("pre.mermaid");
  if (diagrams.length) {
    mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: mermaidTheme() });
    try { await mermaid.run({ nodes: diagrams }); } catch (e) { /* hatalı diyagram: metin kalır */ }
  }
  lastBlocks = blocks; lastLines = lines;
  buildMirror(blocks, lines);
  updateStatus();
}

/* ── İki pano arasında satır senkronlu kaydırma ── */
let syncing = 0;
function syncScroll(from) {
  if (document.body.dataset.mode !== "split" || (syncing && syncing !== from)) return;
  const els = [...preview.querySelectorAll(".blk")];
  const n = Math.min(els.length, tops.length);
  if (!n) return;
  syncing = from;
  const edEnd = mirror.offsetHeight, pvEnd = preview.scrollHeight;
  if (from === 1) { // editör → önizleme
    const st = editor.scrollTop;
    let k = 0; while (k + 1 < n && tops[k + 1] <= st) k++;
    const a = tops[k], b = k + 1 < n ? tops[k + 1] : edEnd;
    const frac = b > a ? (st - a) / (b - a) : 0;
    const ea = els[k].offsetTop, eb = k + 1 < n ? els[k + 1].offsetTop : pvEnd;
    preview.scrollTop = ea + frac * (eb - ea);
  } else {          // önizleme → editör
    const st = preview.scrollTop;
    let k = 0; while (k + 1 < n && els[k + 1].offsetTop <= st) k++;
    const ea = els[k].offsetTop, eb = k + 1 < n ? els[k + 1].offsetTop : pvEnd;
    const frac = eb > ea ? (st - ea) / (eb - ea) : 0;
    const a = tops[k], b = k + 1 < n ? tops[k + 1] : edEnd;
    editor.scrollTop = a + frac * (b - a);
  }
  requestAnimationFrame(() => { syncing = 0; });
}
editor.addEventListener("scroll", () => syncScroll(1));
preview.addEventListener("scroll", () => syncScroll(2));
addEventListener("resize", () => { if (lastBlocks.length) buildMirror(lastBlocks, lastLines); });
function updateStatus() {
  const v = editor.value;
  const kelime = (v.trim().match(/\S+/g) || []).length;
  const s = editor.selectionStart;
  const satır = v.slice(0, s).split("\n").length;
  const sütun = s - (v.lastIndexOf("\n", s - 1) + 1) + 1;
  const seçim = editor.selectionEnd - editor.selectionStart;
  $("stWords").textContent = kelime + " kelime · " + v.length + " karakter" + (seçim ? ` · ${seçim} seçili` : "");
  $("stLines").textContent = `satır ${satır}, sütun ${sütun} / ${v.split("\n").length}`;
  $("stRead").textContent = "~" + Math.max(1, Math.round(kelime / 200)) + " dk okuma";
  $("stState").textContent = dirty ? "● kaydedilmedi" : "kaydedildi";
  $("fname").innerHTML = (dirty ? '<span class="dot">● </span>' : "") + fileName;
  document.title = (dirty ? "● " : "") + fileName + " — cemd";
  if (isElectron) window.cemd.setDirty(dirty);
}
let t;
function schedule() { dirty = true; clearTimeout(t); t = setTimeout(render, 150); updateStatus(); taslakKaydet(); }
editor.addEventListener("input", schedule);
for (const olay of ["click", "keyup", "select", "focus"]) editor.addEventListener(olay, updateStatus);

/* sürükle-bırak ile dosya açma (Electron, web ve Android) */
addEventListener("dragover", (e) => { e.preventDefault(); });
addEventListener("drop", async (e) => {
  e.preventDefault();
  const f = e.dataTransfer?.files?.[0];
  if (!f) return;
  if (isElectron && f.path) {
    const r = await window.cemd.read(f.path);
    if (r) loadFile(r);
    return;
  }
  const r = new FileReader();
  r.onload = () => loadFile({ path: f.name, content: r.result });
  r.readAsText(f);
});

/* ── Dosya işlemleri (Electron varsa native; yoksa web/Android yedeği) ── */
const isElectron = typeof window.cemd !== "undefined";
let webInput; // web/Android dosya seçici

/* .mmd / .svg dosyaları Markdown değildir: mermaid kaynağı çite sarılır, SVG olduğu gibi
   gömülür. Bu dosyalar dönüştürülmüş halde açıldığı için kaynak yolu bırakılmaz —
   kaydetmek üzerine yazmak yerine "Farklı Kaydet"e düşer, özgün dosya bozulmaz. */
function decorate(name, content) {
  const ext = String(name).split(".").pop().toLowerCase();
  if (ext === "mmd" || ext === "mermaid") return "```mermaid\n" + content.trim() + "\n```\n";
  if (ext === "svg") return content.trim() + "\n";
  return content;
}
function loadFile({ path, content }) {
  const asMd = decorate(path, content);
  curPath = asMd === content ? path : null;
  fileName = String(path).split(/[\\/]/).pop() + (asMd === content ? "" : ".md");
  editor.value = asMd; dirty = false; render();
  izle(path, content);
}

/* ── Diskte değişen dosya ── */
let izlenenYol = null, bildirimT;
function izle(path, content) {
  izlenenYol = path;
  if (isElectron) window.cemd.watch(path, content);
}
function diskteDeğişti({ path, content }) {
  if (path !== izlenenYol) return;
  if (dirty && decorate(path, content) !== editor.value &&
      !confirm("Dosya diskte değişti. Kaydedilmemiş değişiklikleriniz silinip son hali yüklensin mi?")) return;
  const { selectionStart, selectionEnd, scrollTop } = editor;
  clearTimeout(taslakT); taslakSil();
  loadFile({ path, content });
  editor.setSelectionRange(selectionStart, selectionEnd); editor.scrollTop = scrollTop;
  updateStatus();
  $("degisti").hidden = false;
  clearTimeout(bildirimT); bildirimT = setTimeout(() => { $("degisti").hidden = true; }, 4000);
}

/* ── Örnek dosyalar (examples.js içine gömülü) ── */
function initExamples() {
  const sel = $("exSel"), list = window.CEMD_EXAMPLES || [];
  if (!sel || !list.length) return;
  for (const ex of list) {
    const o = document.createElement("option");
    o.value = ex.name; o.textContent = ex.label;
    sel.appendChild(o);
  }
  sel.addEventListener("change", () => {
    const ex = list.find((e) => e.name === sel.value);
    sel.value = "";
    if (!ex) return;
    if (dirty && !confirm("Kaydedilmemiş değişiklikler var. Örnek açılsın mı?")) return;
    loadFile({ path: ex.name, content: ex.text });
    curPath = null; // örnekler yeni tampon olarak açılır
  });
}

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
  if (isElectron) { if (!curPath) return doSaveAs(); await window.cemd.write(curPath, editor.value); dirty = false; taslakSil(); updateStatus(); return; }
  return doSaveAs();
}
async function doSaveAs() {
  if (isElectron) { const metin = editor.value, p = await window.cemd.saveAs(metin); if (p) { izle(p, metin); curPath = p; fileName = p.split(/[\\/]/).pop(); dirty = false; taslakSil(); updateStatus(); } return; }
  // web/Android: File System Access API varsa yerinde kaydet, yoksa indir
  if (window.showSaveFilePicker) {
    try {
      const h = await window.showSaveFilePicker({ suggestedName: fileName, types: [{ description: "Markdown", accept: { "text/markdown": [".md"] } }] });
      const w = await h.createWritable(); await w.write(editor.value); await w.close();
      fileName = h.name; dirty = false; taslakSil(); updateStatus(); return;
    } catch (e) { if (e.name === "AbortError") return; }
  }
  const blob = new Blob([editor.value], { type: "text/markdown" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fileName; a.click();
  dirty = false; taslakSil(); updateStatus();
}
function doNew() {
  if (dirty && !confirm("Kaydedilmemiş değişiklikler var. Yeni dosya açılsın mı?")) return;
  curPath = null; fileName = "adsız.md"; editor.value = ""; dirty = false; izle(null); taslakSil(); render(); editor.focus();
}

/* ── Düzenleme çekirdeği ──
   Tüm değişiklikler execCommand("insertText") ile yapılır: tarayıcının kendi geri/ileri al
   yığını korunur, böylece biçimlendirme düğmeleri de Ctrl+Z ile geri alınabilir.
   (editor.value'ya doğrudan yazmak bu yığını siler.) */
function replaceRange(from, to, text, selFrom, selTo) {
  editor.focus();
  editor.setSelectionRange(from, to);
  if (!document.execCommand("insertText", false, text)) { // yedek yol
    const v = editor.value;
    editor.value = v.slice(0, from) + text + v.slice(to);
  }
  if (selFrom != null) editor.setSelectionRange(selFrom, selTo ?? selFrom);
  schedule();
}
const insert = (txt) => replaceRange(editor.selectionStart, editor.selectionEnd, txt);

// seçimi a…b ile sarar; zaten sarılıysa sarmalı kaldırır (aç/kapa)
function wrap(a, b) {
  b = b ?? a;
  const s = editor.selectionStart, e = editor.selectionEnd, v = editor.value;
  if (v.slice(s - a.length, s) === a && v.slice(e, e + b.length) === b) {
    return replaceRange(s - a.length, e + b.length, v.slice(s, e), s - a.length, e - a.length);
  }
  replaceRange(s, e, a + v.slice(s, e) + b, s + a.length, e + a.length);
}

// imlecin bulunduğu satırların [başlangıç, bitiş] karakter aralığı
function lineRange(from = editor.selectionStart, to = editor.selectionEnd) {
  const v = editor.value;
  return [v.lastIndexOf("\n", from - 1) + 1, (v.indexOf("\n", to) + 1 || v.length + 1) - 1];
}

// seçili satırların her birine önek ekler/kaldırır (aç/kapa)
function prefix(p) {
  const [ls, le] = lineRange(), v = editor.value;
  const lines = v.slice(ls, le).split("\n");
  const varMi = lines.every((l) => l.startsWith(p));
  const yeni = lines.map((l) => (varMi ? l.slice(p.length) : p + l)).join("\n");
  replaceRange(ls, le, yeni, ls, ls + yeni.length);
}

// başlık seviyesi: mevcut # işaretlerini n tanesiyle değiştirir (n=0 → başlığı kaldır)
function heading(n) {
  const [ls, le] = lineRange(), v = editor.value;
  const gövde = v.slice(ls, le).replace(/^#{1,6}\s*/, "");
  const yeni = (n ? "#".repeat(n) + " " : "") + gövde;
  replaceRange(ls, le, yeni, ls + yeni.length);
}

/* ── Satır işlemleri ── */
function moveLines(yön) {
  const v = editor.value, [ls, le] = lineRange();
  if (yön < 0 && ls === 0) return;
  if (yön > 0 && le >= v.length) return;
  const blok = v.slice(ls, le);
  if (yön < 0) {
    const öncekiBaş = v.lastIndexOf("\n", ls - 2) + 1;
    const önceki = v.slice(öncekiBaş, ls - 1);
    replaceRange(öncekiBaş, le, blok + "\n" + önceki, öncekiBaş, öncekiBaş + blok.length);
  } else {
    const sonrakiSon = (v.indexOf("\n", le + 1) + 1 || v.length + 1) - 1;
    const sonraki = v.slice(le + 1, sonrakiSon);
    replaceRange(ls, sonrakiSon, sonraki + "\n" + blok, ls + sonraki.length + 1, ls + sonraki.length + 1 + blok.length);
  }
}
function duplicateLines() {
  const [ls, le] = lineRange(), blok = editor.value.slice(ls, le);
  replaceRange(le, le, "\n" + blok, le + 1 + blok.length);
}
function deleteLines() {
  const v = editor.value, [ls, le] = lineRange();
  replaceRange(ls, Math.min(le + 1, v.length), "", ls);
}

/* Tab / Shift+Tab: seçim tek satırdaysa girinti karakteri, çok satırdaysa toplu girinti */
function indent(geri) {
  const s = editor.selectionStart, e = editor.selectionEnd;
  if (!geri && s === e) return insert("  ");
  const [ls, le] = lineRange(), v = editor.value;
  const lines = v.slice(ls, le).split("\n");
  const yeni = lines.map((l) => (geri ? l.replace(/^ {1,2}/, "") : "  " + l)).join("\n");
  replaceRange(ls, le, yeni, ls, ls + yeni.length);
}

/* Enter: liste / alıntı / görev maddelerini otomatik sürdür, boş maddede işareti kaldır */
const madde = /^(\s*)(?:([-*+])\s+(\[[ xX]\]\s+)?|(\d+)([.)])\s+|(>)\s?)/;
function enterDevam(e) {
  const v = editor.value, s = editor.selectionStart;
  if (s !== editor.selectionEnd) return false;
  const ls = v.lastIndexOf("\n", s - 1) + 1;
  const satır = v.slice(ls, s);
  const m = madde.exec(satır);
  if (!m) return false;
  const işaret = m[0];
  if (satır.trim() === işaret.trim()) { // boş madde → işareti sil
    e.preventDefault();
    replaceRange(ls, s, "", ls);
    return true;
  }
  e.preventDefault();
  let yeni = işaret;
  if (m[4]) yeni = m[1] + (parseInt(m[4], 10) + 1) + m[5] + " ";      // numaralı liste sayacı
  else if (m[3]) yeni = m[1] + m[2] + " [ ] ";                        // görev listesi
  insert("\n" + yeni);
  return true;
}

const TABLO = "\n| Başlık | Başlık |\n|--------|--------|\n| hücre | hücre |\n";
const fmt = {
  bold: () => wrap("**"), italic: () => wrap("*"), code: () => wrap("`"),
  strike: () => wrap("~~"), h: () => heading(2), quote: () => prefix("> "), ul: () => prefix("- "),
  ol: () => prefix("1. "), task: () => prefix("- [ ] "), hr: () => insert("\n---\n"),
  table: () => insert(TABLO), image: () => wrap("![", "](https://)"),
  link: () => wrap("[", "](https://)"),
  codeblock: () => insert("\n```\n\n```\n"),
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
  else if (a === "help") toggleHelp(true);
});
$("findbar").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const a = b.dataset.act;
  if (a === "findNext") findNext(false);
  else if (a === "findPrev") findNext(true);
  else if (a === "replOne") replaceOne();
  else if (a === "replAll") replaceAll();
  else if (a === "findClose") findClose();
  else if (a === "findCase") { harfDuyarlı = !harfDuyarlı; b.setAttribute("aria-pressed", String(harfDuyarlı)); findCount(); }
});
$("findIn").addEventListener("input", findCount);
$("findbar").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); findNext(e.shiftKey); }
  else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); findClose(); }
});
/* ── Dışa aktarma ── */
// Önizlemeyi tek başına açılabilen bir HTML belgesine gömer (stil dahil, betik yok).
function htmlBelge() {
  return `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><title>${esc(fileName.replace(/\.[^.]+$/, ""))}</title>
<style>${window.CEMD_CSS || ""}
body{display:block;padding:32px;max-width:900px;margin:0 auto}</style></head>
<body class="markdown-body">
${preview.innerHTML}
</body></html>`;
}
async function exportHTML() {
  const içerik = htmlBelge();
  if (isElectron) {
    const p = await window.cemd.saveHtml(içerik, fileName);
    if (p) { $("stState").textContent = "dışa aktarıldı: " + p.split(/[\\/]/).pop(); }
    return;
  }
  const blob = new Blob([içerik], { type: "text/html" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = fileName.replace(/\.[^.]+$/, "") + ".html"; a.click();
}
const doPrint = () => window.print();

/* ── Taslak kurtarma ──
   Android/web'de dosya sistemi yok, masaüstünde de çökme olabilir: içerik
   localStorage'a yazılır, açılışta dosya yoksa geri yüklenir. */
let taslakT;
function taslakKaydet() {
  clearTimeout(taslakT);
  taslakT = setTimeout(() => {
    try { localStorage.setItem("cemd:draft", JSON.stringify({ ad: fileName, metin: editor.value, t: Date.now() })); }
    catch (e) { /* kota dolu: sessiz geç */ }
  }, 1200);
}
const taslakSil = () => localStorage.removeItem("cemd:draft");
function taslakYükle() {
  try {
    const d = JSON.parse(localStorage.getItem("cemd:draft") || "null");
    if (!d || !d.metin || d.metin === editor.value) return false;
    editor.value = d.metin; fileName = d.ad || "adsız.md"; dirty = true;
    $("stState").textContent = "taslak geri yüklendi";
    return true;
  } catch (e) { return false; }
}

/* ── Arama ve değiştirme ── */
let harfDuyarlı = false;
function findOpen(değiştir) {
  const bar = $("findbar");
  bar.hidden = false;
  $("replIn").style.display = değiştir ? "" : "none";
  const seçim = editor.value.slice(editor.selectionStart, editor.selectionEnd);
  if (seçim && !seçim.includes("\n")) $("findIn").value = seçim;
  $("findIn").focus(); $("findIn").select();
  findCount();
}
function findClose() { $("findbar").hidden = true; editor.focus(); }
const kaynak = () => (harfDuyarlı ? editor.value : editor.value.toLowerCase());
const aranan = () => (harfDuyarlı ? $("findIn").value : $("findIn").value.toLowerCase());

function findCount() {
  const q = aranan(), v = kaynak(), el = $("findStat");
  if (!q) return void (el.textContent = "");
  let n = 0, i = v.indexOf(q);
  while (i >= 0) { n++; i = v.indexOf(q, i + q.length); }
  const sıra = n ? v.slice(0, editor.selectionStart).split(q).length : 0;
  el.textContent = n ? `${Math.min(sıra + (editor.selectionStart === editor.selectionEnd ? 1 : 0), n)}/${n}` : "eşleşme yok";
}
function findNext(geri) {
  const q = aranan(); if (!q) return;
  const v = kaynak();
  let i = geri
    ? v.lastIndexOf(q, Math.max(0, editor.selectionStart - 1))
    : v.indexOf(q, editor.selectionEnd);
  if (i < 0) i = geri ? v.lastIndexOf(q) : v.indexOf(q); // başa/sona sar
  if (i < 0) return findCount();
  editor.focus();
  editor.setSelectionRange(i, i + q.length);
  findCount();
}
function replaceOne() {
  const q = aranan();
  const seçili = harfDuyarlı ? editor.value.slice(editor.selectionStart, editor.selectionEnd)
    : editor.value.slice(editor.selectionStart, editor.selectionEnd).toLowerCase();
  if (q && seçili === q) replaceRange(editor.selectionStart, editor.selectionEnd, $("replIn").value);
  findNext(false);
}
function replaceAll() {
  const q = $("findIn").value; if (!q) return;
  const r = $("replIn").value, v = editor.value;
  let out = "", i = 0, n = 0;
  const hedef = harfDuyarlı ? v : v.toLowerCase(), ara = harfDuyarlı ? q : q.toLowerCase();
  for (;;) {
    const j = hedef.indexOf(ara, i);
    if (j < 0) { out += v.slice(i); break; }
    out += v.slice(i, j) + r; i = j + q.length; n++;
  }
  if (n) replaceRange(0, v.length, out, 0, 0); // tek geri al adımı
  $("findStat").textContent = `${n} değişiklik`;
}

/* ── Kısayollar ── (tek kaynak: yardım paneli de bu tablodan üretilir) */
const KISAYOLLAR = [
  ["Dosya", [
    ["Ctrl+N", "Yeni", doNew],
    ["Ctrl+O", "Aç", doOpen],
    ["Ctrl+S", "Kaydet", doSave],
    ["Ctrl+Shift+S", "Farklı kaydet", doSaveAs],
    ["Ctrl+Shift+E", "HTML olarak dışa aktar", exportHTML],
    ["Ctrl+P", "Yazdır / PDF", doPrint],
  ]],
  ["Düzenle", [
    ["Ctrl+F", "Ara", () => findOpen(false)],
    ["Ctrl+H", "Ara ve değiştir", () => findOpen(true)],
    ["F3 / Shift+F3", "Sonraki / önceki eşleşme", null],
    ["Ctrl+Z", "Geri al", null],
    ["Ctrl+Shift+Z", "İleri al", null],
    ["Ctrl+X / C / V", "Kes / kopyala / yapıştır", null],
    ["Tab / Shift+Tab", "Girinti ekle / kaldır", null],
    ["Alt+↑ / Alt+↓", "Satırı yukarı / aşağı taşı", null],
    ["Ctrl+Shift+D", "Satırı çoğalt", duplicateLines],
    ["Ctrl+Shift+K", "Satırı sil", deleteLines],
    ["Enter", "Liste / alıntı maddesini sürdür", null],
  ]],
  ["Biçim", [
    ["Ctrl+B", "Kalın", () => fmt.bold()],
    ["Ctrl+I", "İtalik", () => fmt.italic()],
    ["Ctrl+`", "Satır içi kod", () => fmt.code()],
    ["Ctrl+Shift+X", "Üstü çizili", () => fmt.strike()],
    ["Ctrl+K", "Bağlantı", () => fmt.link()],
    ["Ctrl+Shift+I", "Görsel", () => fmt.image()],
    ["Ctrl+Alt+1…6", "Başlık seviyesi", null],
    ["Ctrl+Alt+0", "Başlığı kaldır", () => heading(0)],
    ["Ctrl+Shift+L", "Madde listesi", () => fmt.ul()],
    ["Ctrl+Shift+O", "Numaralı liste", () => fmt.ol()],
    ["Ctrl+Shift+G", "Görev listesi", () => fmt.task()],
    ["Ctrl+Shift+Q", "Alıntı", () => fmt.quote()],
    ["Ctrl+Shift+T", "Tablo ekle", () => fmt.table()],
    ["Ctrl+Shift+C", "Kod bloğu", () => fmt.codeblock()],
    ["Ctrl+Shift+M", "Mermaid diyagramı", () => fmt.mermaid()],
    ["Ctrl+Shift+H", "Yatay çizgi", () => fmt.hr()],
  ]],
  ["Görünüm", [
    ["Ctrl+1 / 2 / 3", "Bölünmüş / düzenle / önizleme", null],
    ["Ctrl+D", "Tema değiştir", toggleTheme],
    ["F1", "Bu yardım", () => toggleHelp()],
  ]],
];
const KOMUTLAR = new Map();
for (const [, grup] of KISAYOLLAR) for (const [k, , f] of grup) if (f) KOMUTLAR.set(k, f);
KOMUTLAR.set("Ctrl+1", () => setMode("split"));
KOMUTLAR.set("Ctrl+2", () => setMode("edit"));
KOMUTLAR.set("Ctrl+3", () => setMode("view"));
for (let n = 0; n <= 6; n++) KOMUTLAR.set(`Ctrl+Alt+${n}`, () => heading(n));

function kombo(e) {
  const p = [];
  if (e.ctrlKey || e.metaKey) p.push("Ctrl");
  if (e.altKey) p.push("Alt");
  if (e.shiftKey) p.push("Shift");
  p.push(e.key.length === 1 ? e.key.toUpperCase() : e.key);
  return p.join("+");
}

document.addEventListener("keydown", (e) => {
  const editörde = document.activeElement === editor;
  if (editörde && e.key === "Tab") { e.preventDefault(); return indent(e.shiftKey); }
  if (editörde && e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.altKey && enterDevam(e)) return;
  if (e.altKey && !e.ctrlKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
    e.preventDefault(); return moveLines(e.key === "ArrowUp" ? -1 : 1);
  }
  if (e.key === "F1") { e.preventDefault(); return toggleHelp(); }
  if (e.key === "F3") { e.preventDefault(); return findNext(e.shiftKey); }
  if (e.key === "Escape") { toggleHelp(false); if (!$("findbar").hidden) findClose(); return; }
  const f = KOMUTLAR.get(kombo(e));
  if (f) { e.preventDefault(); f(); }
});

/* ── Kısayol yardımı ── */
// Sürüm CI'da version.json'a yazılır; burada ana süreçten okunur (Android/web'de boş kalır).
async function sürümüGöster() {
  if (!isElectron || !window.cemd.version) return;
  try { $("appVer").textContent = "sürüm " + (await window.cemd.version()); } catch (e) { /* önemsiz */ }
}
function toggleHelp(göster) {
  const d = $("help");
  const aç = göster ?? !d.open;
  if (!aç) return d.open && d.close();
  if (!d.dataset.dolu) {
    d.querySelector(".body").innerHTML = KISAYOLLAR.map(([ad, grup]) =>
      `<section><h3>${ad}</h3><table>` +
      grup.map(([k, aç2]) => `<tr><td><kbd>${k.replace(/</g, "&lt;")}</kbd></td><td>${aç2}</td></tr>`).join("") +
      `</table></section>`).join("");
    d.dataset.dolu = "1";
  }
  d.showModal();
}

/* ana süreçten (yalnızca Electron) */
if (isElectron) {
  window.cemd.onOpen((data) => loadFile(data));
  window.cemd.onChanged(diskteDeğişti);
  window.cemd.onMenu((action) => {
    if (action === "new") doNew(); else if (action === "open") doOpen(); else if (action === "save") doSave();
    else if (action === "saveas") doSaveAs(); else if (action === "theme") toggleTheme();
    else if (action === "print") doPrint(); else if (action === "exporthtml") exportHTML();
    else if (action.startsWith("mode:")) setMode(action.slice(5));
  });
}

/* başlangıç */
(function init() {
  const th = localStorage.getItem("cemd:theme"); if (th) document.documentElement.setAttribute("data-theme", th);
  const md = localStorage.getItem("cemd:mode"); if (md) setMode(md);
  initExamples();
  sürümüGöster();
  if (!curPath) taslakYükle();
  editor.value = "# Merhaba 👋\n\ncemd — canlı önizlemeli Markdown editörü.\n\n## Mermaid diyagramı\n\n```mermaid\ngraph LR;\n  A[Yaz] --> B[Önizle];\n  B --> C{Beğendin mi?};\n  C -->|Evet| D[Kaydet];\n  C -->|Hayır| A;\n```\n\n## Animasyonlu SVG\n\n<svg width=\"120\" height=\"120\" viewBox=\"0 0 120 120\">\n  <circle cx=\"60\" cy=\"60\" r=\"20\" fill=\"#8b83ff\">\n    <animate attributeName=\"r\" values=\"20;45;20\" dur=\"2s\" repeatCount=\"indefinite\"/>\n    <animate attributeName=\"opacity\" values=\"1;.3;1\" dur=\"2s\" repeatCount=\"indefinite\"/>\n  </circle>\n</svg>\n\n- Liste, **kalın**, *italik*, `kod`\n- Tablo, alıntı, bağlantı desteği\n";
  render();
})();
