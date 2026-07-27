// examples/ altındaki örnek dosyaları renderer/examples.js içine gömer.
// Neden gömüyoruz: Electron file:// ve Android WebView'de göreli dosya fetch'i
// engelli; tek JS dosyası her platformda çalışır.
// Çalıştır: npm run examples
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..", "examples");
const OUT = path.join(__dirname, "..", "renderer", "examples.js");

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
/* OTOMATİK ÜRETİLDİ — elle düzenleme. Kaynak: gui/examples/, üreten: npm run examples */
window.CEMD_EXAMPLES = ${JSON.stringify(items, null, 2)};
`;
fs.writeFileSync(OUT, out, "utf8");
console.log(`${items.length} örnek gömüldü → ${path.relative(process.cwd(), OUT)}`);
