// La liste du cache hors ligne correspond exactement aux fichiers livrés
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
const sw = readFileSync("sw.js", "utf8"),
  files = JSON.parse(sw.match(/const FILES = (\{.*?\});/)[1]),
  html = readFileSync("index.html", "utf8");
test("empreintes à jour : lancer npm run maj avant de publier", () => {
  for (const [f, h] of Object.entries(files))
    assert.equal(
      createHash("sha256")
        .update(readFileSync(f === "./" ? "index.html" : f))
        .digest("hex")
        .slice(0, 10),
      h,
      f,
    );
});
test("tous les modules et schémas sont prévus hors ligne et préchargés", () => {
  for (const f of readdirSync("js")) {
    assert.ok(files["js/" + f], f);
    if (f !== "theme.js") assert.ok(html.includes(`modulepreload" href="js/${f}"`), f);
  }
  for (const f of readdirSync("img/ex").filter((x) => x.endsWith(".webp"))) assert.ok(files["img/ex/" + f], f);
});
