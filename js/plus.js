// Calculs purs des ajouts : reprise, séance courte, compléter le repas, défi entre inscrits. Testés dans tests/plus.test.mjs.
import { daysBetween, pickLoad, round } from "./engine.js";
export const REPRISE_GAP = 10, REPRISE_DAYS = 7, REPRISE_LOAD = 0.8;
// Date de début de la semaine de reprise en cours, ou null. sessions : de la plus récente à la plus ancienne.
export function repriseFrom(sessions, today) {
  const last = sessions[0]; if (!last) return null;
  if (daysBetween(last.date, today) > REPRISE_GAP) return today; // pas de séance depuis plus de 10 jours : la reprise commence
  return last.backFrom && daysBetween(last.backFrom, today) < REPRISE_DAYS ? last.backFrom : null;
}
// Charge de reprise : 80 % arrondis à une charge disponible, jamais au-dessus de l'ancienne
export function repriseLoad(kg, loads, assist) {
  if (!kg) return kg; if (assist) return pickLoad(loads, kg / REPRISE_LOAD, 0); const v = pickLoad(loads, kg * REPRISE_LOAD, 0); return v > kg ? kg : v;
}
// Séance courte : les premiers exercices du programme, 3 séries au plus, tant que ça tient dans le temps donné
export function shortItems(items, budgetMin = 30) {
  const out = []; let t = 0;
  for (const i of items) { const sets = Math.min(3, i.sets), m = (sets * (45 + i.rest)) / 60; if (out.length >= 2 && t + m > budgetMin) break; out.push({ ...i, sets }); t += m; }
  return { items: out, min: Math.round(t) };
}
// Compléter les protéines : grammes qui comblent le reste sans dépasser les calories ni les glucides restants
export function fill(foods, left) {
  const out = [];
  for (const f of foods) {
    if (!f || f.liquid || !(f.p > 0) || !(f.kcal > 0) || (f.p / f.kcal) * 100 < 6) continue; // au moins 6 g de protéines pour 100 kcal
    let g = Math.min((left.p / f.p) * 100, (left.kcal / f.kcal) * 100, f.c > 0 ? (left.c / f.c) * 100 : Infinity, f.max || 250); g = Math.floor(g / 10) * 10; if (g < 40) continue;
    out.push({ f, g, p: round((f.p * g) / 100, 1), kcal: round((f.kcal * g) / 100), dens: f.p / f.kcal });
  }
  return out.sort((a, b) => b.p - a.p || b.dens - a.dens);
}
// Défi : seulement le nombre de séances de la semaine, jamais le poids ni les repas
export const defiText = (name, week, n) => `FITDEFI|${name.replace(/\|/g, " ").slice(0, 30)}|${week}|${n}`;
export function defiRead(txt) {
  const m = String(txt || "").match(/FITDEFI\|([^|\n]{1,30})\|(\d{4}-\d{2}-\d{2})\|(\d{1,2})/); if (!m) return null;
  const n = +m[3]; return n <= 14 ? { name: m[1].trim(), week: m[2], n } : null;
}
