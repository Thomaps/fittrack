// À lancer avant chaque mise en ligne : la version du cache suit le contenu des fichiers.
import { createHash } from "node:crypto"; import { readFileSync, writeFileSync } from "node:fs";
const sw = readFileSync("sw.js", "utf8"), names = [...sw.match(/const FILES = (\[.*\]);/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const files = names.map((n) => (n === "./" ? "index.html" : /[./]/.test(n) ? n : `js/${n}.js`)), h = createHash("sha256"); for (const f of files) h.update(readFileSync(f));
const v = h.digest("hex").slice(0, 10); writeFileSync("sw.js", sw.replace(/const VERSION = "[^"]*"/, `const VERSION = "${v}"`)); console.log(v, files.length, "fichiers");
