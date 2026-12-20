// À lancer avant chaque mise en ligne : liste les schémas et recalcule la version du cache hors ligne.
import { createHash } from "node:crypto"; import { readFileSync, writeFileSync, readdirSync } from "node:fs";
let sw = readFileSync("sw.js", "utf8"); const img = readdirSync("img/ex").filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)).sort();
sw = sw.replace(/const IMAGES = \[.*?\];/, "const IMAGES = " + JSON.stringify(img) + ";");
const files = new Function(sw.match(/const IMAGES = .*?;\nconst FILES = .*?;\n/s)[0] + "return FILES")().map((f) => (f === "./" ? "index.html" : f)), h = createHash("sha256"); for (const f of files) h.update(readFileSync(f));
const v = h.digest("hex").slice(0, 10); writeFileSync("sw.js", sw.replace(/const VERSION = "[^"]*"/, `const VERSION = "${v}"`)); console.log(v, files.length, "fichiers");
