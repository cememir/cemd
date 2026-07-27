// cemd GUI — Electron ana süreç: pencere, menü, dosya aç/kaydet, çift-tık ilişkilendirme.
const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require("electron");
const fs = require("fs");
const path = require("path");

let win;
let pendingFile = null; // çift-tık / komut satırı ile açılan dosya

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
    if (f && fs.existsSync(f)) win.webContents.send("file:open", { path: f, content: fs.readFileSync(f, "utf8") });
    pendingFile = null;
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
      submenu: [{ label: "cemd Hakkında", click: () => dialog.showMessageBox(win, { title: "cemd", message: "cemd", detail: "Çok platformlu Markdown editörü\nCanlı önizleme · mermaid · animasyonlu SVG\nsürüm " + app.getVersion() }) }],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ── IPC: dosya işlemleri ──
ipcMain.handle("dialog:open", async () => {
  const r = await dialog.showOpenDialog(win, {
    properties: ["openFile"],
    filters: [
      { name: "Markdown", extensions: ["md", "markdown", "mkd", "txt"] },
      { name: "Mermaid", extensions: ["mmd", "mermaid"] },
      { name: "SVG", extensions: ["svg"] },
    ],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  return { path: r.filePaths[0], content: fs.readFileSync(r.filePaths[0], "utf8") };
});
ipcMain.handle("dialog:saveas", async (_e, content) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: "adsiz.md", filters: [{ name: "Markdown", extensions: ["md"] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, content, "utf8");
  return r.filePath;
});
ipcMain.handle("file:write", async (_e, { path: p, content }) => {
  fs.writeFileSync(p, content, "utf8");
  return true;
});

app.whenReady().then(() => { installExamples(); createWindow(); });
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
