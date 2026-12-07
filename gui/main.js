// cemd GUI — Electron ana süreç: pencere, menü, dosya aç/kaydet, çift-tık ilişkilendirme.
const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require("electron");
const fs = require("fs");
const path = require("path");

let win;
let pendingFile = null; // çift-tık / komut satırı ile açılan dosya
let kirli = false;      // renderer'dan bildirilen "kaydedilmemiş değişiklik" durumu

// Sürüm etiketi tarih-saat biçiminde (YYYYMMDD.HHMMSS) ve semver'a uymadığı için
// package.json'a yazılamıyor; CI paketlemeden önce version.json üretir.
function sürüm() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, "version.json"), "utf8")).version; }
  catch (e) { return app.getVersion() + " (geliştirme)"; }
}

/* ── Son açılan dosyalar ── */
const RECENT_DOSYA = () => path.join(app.getPath("userData"), "recent.json");
let recent = [];
function recentYükle() {
  try { recent = JSON.parse(fs.readFileSync(RECENT_DOSYA(), "utf8")).filter((p) => fs.existsSync(p)); }
  catch (e) { recent = []; }
}
function recentEkle(p) {
  if (!p) return;
  recent = [p, ...recent.filter((x) => x !== p)].slice(0, 10);
  try { fs.writeFileSync(RECENT_DOSYA(), JSON.stringify(recent), "utf8"); } catch (e) { /* yazılamadı: sessiz geç */ }
  buildMenu();
}
function recentAç(p) {
  if (!fs.existsSync(p)) return;
  send("file:open", { path: p, content: fs.readFileSync(p, "utf8") });
  recentEkle(p);
}

/* ── Açık dosyayı izle ── */
// watchFile (yoklama): editörlerin "geçici dosya + rename" kaydında fs.watch kopar.
let izlenen = null, bilinen = null; // izlenen yol, diskte olduğunu bildiğimiz içerik
function izle(p, content) {
  if (izlenen) fs.unwatchFile(izlenen);
  izlenen = p && path.isAbsolute(p) ? p : null;
  bilinen = content;
  if (!izlenen) return;
  fs.watchFile(izlenen, { interval: 500 }, () => {
    let yeni;
    try { yeni = fs.readFileSync(p, "utf8"); } catch (e) { return; } // silindi/taşındı: editördeki kalsın
    if (yeni === bilinen) return;
    bilinen = yeni;
    send("file:changed", { path: p, content: yeni });
  });
}

function fileFromArgv(argv) {
  // İlk gerçek dosya argümanını bul (Electron/flag'leri atla)
  for (const a of argv.slice(1)) {
    if (a && !a.startsWith("-") && /\.(md|markdown|mkd|txt|mmd|mermaid|svg)$/i.test(a) && fs.existsSync(a)) {
      return path.resolve(a);
    }
  }
  return null;
}

// Tek örnek (ikinci açılış aynı pencereye dosya gönderir)
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", (_e, argv) => {
    const f = fileFromArgv(argv);
    if (f && win) { win.webContents.send("file:open", { path: f, content: fs.readFileSync(f, "utf8") }); win.focus(); }
  });
}

// macOS: Finder'dan çift-tık
app.on("open-file", (e, p) => {
  e.preventDefault();
  if (win) win.webContents.send("file:open", { path: p, content: fs.readFileSync(p, "utf8") });
  else pendingFile = p;
});

// Örnek dosyalar kurulumla birlikte gelir; ilk açılışta Belgeler altına kopyalanır.
// Kullanıcının sildiği/düzenlediği dosyalar geri yazılmaz (var olan atlanır).
const ORNEK_DIZIN = () => path.join(app.getPath("documents"), "cemd-örnekler");
function installExamples() {
  const src = app.isPackaged ? path.join(process.resourcesPath, "examples") : path.join(__dirname, "examples");
  const dst = ORNEK_DIZIN();
  try {
    if (!fs.existsSync(src)) return;
    fs.mkdirSync(dst, { recursive: true });
    for (const f of fs.readdirSync(src)) {
      const hedef = path.join(dst, f);
      if (!fs.existsSync(hedef)) fs.copyFileSync(path.join(src, f), hedef);
    }
  } catch (e) {
    console.error("örnekler kopyalanamadı:", e.message);
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200, height: 800, minWidth: 720, minHeight: 480,
    backgroundColor: "#0d1017",
    icon: path.join(__dirname, "assets", "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false },
  });
  win.loadFile(path.join(__dirname, "renderer", "index.html"));

  win.webContents.on("did-finish-load", () => {
    const f = pendingFile || fileFromArgv(process.argv);
    if (f && fs.existsSync(f)) { win.webContents.send("file:open", { path: f, content: fs.readFileSync(f, "utf8") }); recentEkle(f); }
    pendingFile = null;
  });

  // kaydedilmemiş değişiklikle kapatmaya karşı koruma
  win.on("close", (e) => {
    if (!kirli) return;
    e.preventDefault();
    const seçim = dialog.showMessageBoxSync(win, {
      type: "warning",
      buttons: ["Kaydet ve çık", "Kaydetmeden çık", "Vazgeç"],
      defaultId: 0, cancelId: 2,
      message: "Kaydedilmemiş değişiklikler var",
      detail: "Çıkmadan önce ne yapılsın?",
    });
    if (seçim === 2) return;
    if (seçim === 0) { send("menu:save"); setTimeout(() => { kirli = false; win.destroy(); }, 400); return; }
    kirli = false;
    win.destroy();
  });

  buildMenu();
}

function send(channel, ...args) { if (win) win.webContents.send(channel, ...args); }

function buildMenu() {
  const mod = process.platform === "darwin" ? "Cmd" : "Ctrl";
  const template = [
    {
      label: "Dosya",
      submenu: [
        { label: "Yeni", accelerator: `${mod}+N`, click: () => send("menu:new") },
        { label: "Aç…", accelerator: `${mod}+O`, click: () => send("menu:open") },
        { label: "Kaydet", accelerator: `${mod}+S`, click: () => send("menu:save") },
        { label: "Farklı Kaydet…", accelerator: `${mod}+Shift+S`, click: () => send("menu:saveas") },
        { type: "separator" },
        {
          label: "Son Dosyalar",
          submenu: recent.length
            ? [...recent.map((p) => ({ label: path.basename(p), sublabel: p, click: () => recentAç(p) })),
               { type: "separator" }, { label: "Listeyi Temizle", click: () => { recent = []; recentEkle(null); buildMenu(); } }]
            : [{ label: "(boş)", enabled: false }],
        },
        { type: "separator" },
        { label: "HTML Olarak Dışa Aktar…", accelerator: `${mod}+Shift+E`, click: () => send("menu:exporthtml") },
        { label: "Yazdır / PDF…", accelerator: `${mod}+P`, click: () => send("menu:print") },
        { type: "separator" },
        { label: "Örnek Dosyalar Klasörü", click: () => { installExamples(); shell.openPath(ORNEK_DIZIN()); } },
        { type: "separator" },
        { role: "quit", label: "Çıkış" },
      ],
    },
    {
      label: "Düzen",
      submenu: [
        { role: "undo", label: "Geri Al" }, { role: "redo", label: "Yinele" }, { type: "separator" },
        { role: "cut", label: "Kes" }, { role: "copy", label: "Kopyala" }, { role: "paste", label: "Yapıştır" },
        { role: "selectAll", label: "Tümünü Seç" },
      ],
    },
    {
      label: "Görünüm",
      submenu: [
        { label: "Bölünmüş", accelerator: `${mod}+1`, click: () => send("menu:mode", "split") },
        { label: "Sadece Düzenle", accelerator: `${mod}+2`, click: () => send("menu:mode", "edit") },
        { label: "Sadece Önizleme", accelerator: `${mod}+3`, click: () => send("menu:mode", "view") },
        { type: "separator" },
        { label: "Tema Değiştir", accelerator: `${mod}+D`, click: () => send("menu:theme") },
        { type: "separator" },
        { role: "toggledevtools", label: "Geliştirici Araçları" },
        { role: "resetZoom", label: "Yakınlaştırmayı Sıfırla" }, { role: "zoomIn", label: "Yakınlaştır" }, { role: "zoomOut", label: "Uzaklaştır" },
      ],
    },
    {
      label: "Yardım",
      submenu: [{ label: "cemd Hakkında", click: () => dialog.showMessageBox(win, { title: "cemd", message: "cemd", detail: "Çok platformlu Markdown editörü\nCanlı önizleme · mermaid · animasyonlu SVG\nsürüm " + sürüm() }) }],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ── IPC: dosya işlemleri ──
ipcMain.handle("dialog:open", async () => {
  const r0 = await dialog.showOpenDialog(win, {
    properties: ["openFile"],
    filters: [
      { name: "Markdown", extensions: ["md", "markdown", "mkd", "txt"] },
      { name: "Mermaid", extensions: ["mmd", "mermaid"] },
      { name: "SVG", extensions: ["svg"] },
    ],
  });
  if (r0.canceled || !r0.filePaths[0]) return null;
  recentEkle(r0.filePaths[0]);
  return { path: r0.filePaths[0], content: fs.readFileSync(r0.filePaths[0], "utf8") };
});
ipcMain.handle("dialog:saveas", async (_e, content) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: "adsiz.md", filters: [{ name: "Markdown", extensions: ["md"] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, content, "utf8");
  return r.filePath;
});
ipcMain.handle("file:write", async (_e, { path: p, content }) => {
  fs.writeFileSync(p, content, "utf8");
  if (p === izlenen) bilinen = content; // kendi kaydımız "değişti" sayılmasın
  recentEkle(p);
  return true;
});
ipcMain.handle("file:read", async (_e, p) => {
  if (!fs.existsSync(p)) return null;
  recentEkle(p);
  return { path: p, content: fs.readFileSync(p, "utf8") };
});
ipcMain.handle("dialog:savehtml", async (_e, { content, name }) => {
  const r = await dialog.showSaveDialog(win, {
    defaultPath: (name || "belge").replace(/\.[^.]+$/, "") + ".html",
    filters: [{ name: "HTML", extensions: ["html", "htm"] }],
  });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, content, "utf8");
  return r.filePath;
});
ipcMain.on("file:watch", (_e, { path: p, content }) => izle(p, content));
ipcMain.on("state:dirty", (_e, d) => { kirli = !!d; });
ipcMain.handle("app:version", async () => sürüm());

app.whenReady().then(() => { recentYükle(); installExamples(); createWindow(); });
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
