// examples/ altındaki örnek dosyaları ve renderer/style.css'i renderer/embedded.js
// içine gömer. Neden gömüyoruz: Electron file:// ve Android WebView'de göreli dosya
// fetch'i engelli; tek JS dosyası her platformda çalışır. CSS ayrıca HTML dışa
// aktarmada tek başına açılabilen belge üretmek için gerekiyor.
// Çalıştır: npm run examples
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..", "examples");
const CSS = path.join(__dirname, "..", "renderer", "style.css");
const OUT = path.join(__dirname, "..", "renderer", "embedded.js");

const ETIKET = {
  "ornek.md": "Markdown örneği",
  "mermaid.md": "Mermaid diyagramları",
  "diyagram.mmd": "Mermaid kaynağı (.mmd)",
  "animasyon.svg": "Animasyonlu SVG",
};

const files = fs.readdirSync(SRC).sort();
const items = files.map((name) => ({
  name,
  label: ETIKET[name] || name,
  text: fs.readFileSync(path.join(SRC, name), "utf8"),
}));

const out = `"use strict";
/* OTOMATİK ÜRETİLDİ — elle düzenleme. Kaynak: gui/examples/ + renderer/style.css
   Üreten: npm run examples */
window.CEMD_EXAMPLES = ${JSON.stringify(items, null, 2)};
window.CEMD_CSS = ${JSON.stringify(fs.readFileSync(CSS, "utf8"))};
`;
fs.writeFileSync(OUT, out, "utf8");
console.log(`${items.length} örnek + stil gömüldü → ${path.relative(process.cwd(), OUT)}`);
