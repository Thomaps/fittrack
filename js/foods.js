// Aliments : base Ciqual embarquée, Open Food Facts par code-barres, analyses collées depuis Claude
import { S, put } from "./store.js";
import { round } from "./engine.js";
let base = null;
const norm = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .replace(/[^a-z0-9%]+/g, " ")
    .trim();
export async function loadBase() {
  if (base) return base;
  const r = await fetch("data/ciqual.json");
  base = (await r.json()).map((a) => ({
    name: a[0],
    kcal: a[1],
    p: a[2],
    c: a[3],
    f: a[4],
    liquid: !!a[6],
    src: "Ciqual",
    n: " " + norm(a[0]),
  }));
  return base;
}
export function search(q) {
  const raw = norm(q).split(" ").filter(Boolean);
  if (!raw.length) return [];
  const t = raw.map((w) => (w.length > 3 ? w.replace(/[sx]$/, "") : w)),
    mine = Object.values(S.foods).map((f) => ({ ...f, n: " " + norm(f.name + " " + (f.brand || "")), own: true })),
    out = [];
  for (const f of [...mine, ...(base || [])]) {
    let sc = f.own ? 40 : 0,
      ok = true;
    for (const w of t) {
      const i = f.n.indexOf(" " + w);
      if (i < 0) {
        ok = false;
        break;
      }
      if (i === 0) sc += 20;
      const next = f.n[i + 1 + w.length];
      if (!next || next === " " || ((next === "s" || next === "x") && (f.n[i + 2 + w.length] || " ") === " ")) sc += 12;
      sc -= i * 0.15;
    }
    if (ok) out.push([sc - f.n.length * 0.12, f]);
  }
  return out
    .sort((a, b) => b[0] - a[0])
    .slice(0, 40)
    .map((x) => x[1]);
}
export async function byBarcode(code) {
  const id = "off-" + code;
  if (S.foods[id]) return S.foods[id];
  const ctl = new AbortController(),
    to = setTimeout(() => ctl.abort(), 12000);
  let r;
  try {
    r = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=code,product_name,product_name_fr,brands,nutriments,serving_quantity,categories_tags&app_name=FitTrack`,
      { signal: ctl.signal },
    );
  } catch {
    throw new Error("Pas de connexion à Open Food Facts. Réessaie avec du réseau ou saisis le produit à la main.");
  } finally {
    clearTimeout(to);
  }
  if (r.status === 429 || r.status === 503) throw new Error("Open Food Facts limite les demandes. Attends une minute puis réessaie.");
  const j = r.ok || r.status === 404 ? await r.json().catch(() => null) : null;
  if (!j || !j.product) throw new Error("Produit absent d'Open Food Facts. Saisis les valeurs de l'étiquette.");
  return fromOff(code, j.product);
}
export function fromOff(code, p) {
  const n = p.nutriments || {},
    num = (k) => (n[k] === undefined || n[k] === "" ? null : Number(n[k]));
  let kcal = num("energy-kcal_100g");
  if (kcal === null && num("energy_100g") !== null) kcal = num("energy_100g") / 4.184;
  const a = { p: num("proteins_100g"), c: num("carbohydrates_100g"), f: num("fat_100g") };
  if (kcal === null || Object.values(a).some((v) => v === null || !Number.isFinite(v)))
    throw new Error("Fiche incomplète sur Open Food Facts. Saisis les valeurs de l'étiquette.");
  const f = {
    id: "off-" + code,
    name: p.product_name_fr || p.product_name || "Produit " + code,
    brand: (p.brands || "").split(",")[0].trim(),
    kcal: round(kcal),
    p: round(a.p, 1),
    c: round(a.c, 1),
    f: round(a.f, 1),
    serving: Number(p.serving_quantity) || null,
    liquid: (p.categories_tags || []).includes("en:beverages"),
    src: "Open Food Facts",
  };
  const calc = 4 * f.p + 4 * f.c + 9 * f.f;
  if (f.kcal > 40 && Math.abs(calc - f.kcal) > 0.3 * f.kcal) f.doubt = true;
  return f;
}
export const remember = (f) => put("foods", f);

// Analyse collée depuis Claude : on vérifie tout avant de l'accepter
export function parseAnalysis(text) {
  // Les modèles d'Apple ou d'ailleurs ajoutent parfois des guillemets typographiques ou des unités : on les tolère
  const s = String(text || "")
      .replace(/[“”«»]/g, '"')
      .replace(/[‘’]/g, "'"),
    a = s.indexOf("{"),
    b = s.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("Aucune analyse trouvée. Copie le résultat complet depuis la page Scan repas.");
  let o;
  try {
    o = JSON.parse(s.slice(a, b + 1));
  } catch {
    throw new Error("Analyse incomplète. Recopie le résultat en entier.");
  }
  const num = (v) => {
    if (v === undefined || v === null || v === "") return null;
    const n =
      typeof v === "number"
        ? v
        : parseFloat(
            String(v)
              .replace(",", ".")
              .replace(/[^\d.]+/g, " ")
              .trim(),
          );
    return Number.isFinite(n) && n >= 0 && n < 10000 ? n : null;
  };
  const list = o.aliments || o.items || o.foods || o.ingredients;
  const items = (Array.isArray(list) ? list : [])
    .slice(0, 30)
    .map((i) => {
      i = {
        ...i,
        nom: i.nom || i.name,
        grammes: i.grammes ?? i.grams ?? i.poids,
        kcal: i.kcal ?? i.calories,
        p: i.p ?? i.proteines ?? i.protein,
        g: i.g ?? i.glucides ?? i.carbs,
        l: i.l ?? i.lipides ?? i.fat,
      };
      const g = num(i.grammes),
        kcal = num(i.kcal);
      if (!i.nom || !g || kcal === null) return null;
      const lo = num(i.kcal_min) ?? kcal * 0.8,
        hi = num(i.kcal_max) ?? kcal * 1.2;
      return {
        name: String(i.nom).slice(0, 80),
        g: round(g),
        kcal: round(kcal),
        p: round(num(i.p) || 0, 1),
        c: round(num(i.g) || 0, 1),
        f: round(num(i.l) || 0, 1),
        lo: round(Math.min(lo, kcal)),
        hi: round(Math.max(hi, kcal)),
        liquid: i.liquide === true || i.liquide === "true",
        est: true,
      };
    })
    .filter(Boolean);
  if (!items.length) throw new Error("L'analyse ne contient aucun aliment exploitable.");
  return { name: String(o.nom || o.name || "Repas").slice(0, 60), items };
}
