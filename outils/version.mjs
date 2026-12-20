// À lancer avant chaque mise en ligne : liste les fichiers de l'app et leurs empreintes pour le cache hors ligne.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const hash = (b) => createHash("sha256").update(b).digest("hex").slice(0, 10),
  dir = (d, re) =>
    readdirSync(d)
      .filter((f) => re.test(f))
      .sort()
      .map((f) => `${d}/${f}`);
const js = dir("js", /\.js$/),
  modules = js.filter((f) => f !== "js/theme.js");
// Tous les modules sont demandés en même temps, au lieu d'être découverts l'un après l'autre
const html = readFileSync("index.html", "utf8").replace(
  /<!-- modules -->.*?<!-- \/modules -->/s,
  `<!-- modules -->${modules.map((f) => `<link rel="modulepreload" href="${f}">`).join("")}<!-- /modules -->`,
);
writeFileSync("index.html", html);
const files = { "./": hash(html) };
for (const f of [
  ...js,
  "css/app.css",
  "manifest.webmanifest",
  "data/ciqual.json",
  ...dir("vendor", /\.(m?js|wasm)$/),
  ...dir("icons", /^icon-\d+\.png$/),
  ...dir("img/ex", /\.webp$/),
])
  files[f] = hash(readFileSync(f));
const list = JSON.stringify(files),
  v = hash(list);
writeFileSync(
  "sw.js",
  readFileSync("sw.js", "utf8")
    .replace(/const FILES = \{.*?\};/, `const FILES = ${list};`)
    .replace(/const VERSION = "[^"]*"/, `const VERSION = "${v}"`),
);
console.log(v, Object.keys(files).length, "fichiers");
