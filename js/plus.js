// Calculs purs des ajouts : reprise, séance courte, compléter le repas, défi entre inscrits. Testés dans tests/plus.test.mjs.
import { daysBetween, addDays, pickLoad, round } from "./engine.js";
export const REPRISE_GAP = 10,
  REPRISE_DAYS = 7,
  REPRISE_LOAD = 0.8;
// Date de début de la semaine de reprise en cours, ou null. sessions : de la plus récente à la plus ancienne.
export function repriseFrom(sessions, today) {
  const last = sessions[0];
  if (!last) return null;
  if (daysBetween(last.date, today) > REPRISE_GAP) return today; // pas de séance depuis plus de 10 jours : la reprise commence
  return last.backFrom && daysBetween(last.backFrom, today) < REPRISE_DAYS ? last.backFrom : null;
}
// Charge de reprise : 80 % arrondis à une charge disponible, jamais au-dessus de l'ancienne
export function repriseLoad(kg, loads, assist) {
  if (!kg) return kg;
  if (assist) return pickLoad(loads, kg / REPRISE_LOAD, 0);
  const v = pickLoad(loads, kg * REPRISE_LOAD, 0);
  return v > kg ? kg : v;
}
// Séance courte : les premiers exercices du programme, 3 séries au plus, tant que ça tient dans le temps donné
export function shortItems(items, budgetMin = 30) {
  const out = [];
  let t = 0;
  for (const i of items) {
    const sets = Math.min(3, i.sets),
      m = (sets * (45 + i.rest)) / 60;
    if (out.length >= 2 && t + m > budgetMin) break;
    out.push({ ...i, sets });
    t += m;
  }
  return { items: out, min: Math.round(t) };
}
// Compléter les protéines : grammes qui comblent le reste sans dépasser les calories ni les glucides restants
export function fill(foods, left) {
  const out = [];
  for (const f of foods) {
    if (!f || f.liquid || !(f.p > 0) || !(f.kcal > 0) || (f.p / f.kcal) * 100 < 6) continue; // au moins 6 g de protéines pour 100 kcal
    let g = Math.min((left.p / f.p) * 100, (left.kcal / f.kcal) * 100, f.c > 0 ? (left.c / f.c) * 100 : Infinity, f.max || 250);
    g = Math.floor(g / 10) * 10;
    if (g < 40) continue;
    out.push({ f, g, p: round((f.p * g) / 100, 1), kcal: round((f.kcal * g) / 100), dens: f.p / f.kcal });
  }
  return out.sort((a, b) => b.p - a.p || b.dens - a.dens);
}
// Défi : seulement le nombre de séances de la semaine, jamais le poids ni les repas
export const defiText = (name, week, n) => `FITDEFI|${name.replace(/\|/g, " ").slice(0, 30)}|${week}|${n}`;
export function defiRead(txt) {
  const m = String(txt || "").match(/FITDEFI\|([^|\n]{1,30})\|(\d{4}-\d{2}-\d{2})\|(\d{1,2})/);
  if (!m) return null;
  const n = +m[3];
  return n <= 14 ? { name: m[1].trim(), week: m[2], n } : null;
}
// Programme sur mesure : jours, durée, niveau, articulations à ménager, matériel de la salle
import { EXERCISES } from "./catalog.js";
import { canDo, canCardio } from "./gym.js";
const RANK = { machine: 6, poulie: 5, halteres: 4, banc: 3, elastique: 2, corps: 1 };
const SLOTS = {
  full: [
    ["squat"],
    ["poussee-h"],
    ["tirage-v"],
    ["charniere", "flex-genou"],
    ["tirage-h"],
    ["poussee-v", "elevation"],
    ["tronc"],
    ["ext-genou"],
    ["curl"],
    ["ext-coude"],
  ],
  upper: [["poussee-h"], ["tirage-v"], ["poussee-v"], ["tirage-h"], ["elevation"], ["ext-coude"], ["curl"], ["arriere-epaule"], ["ecarte"]],
  lower: [["squat"], ["flex-genou"], ["charniere"], ["ext-genou"], ["mollets"], ["tronc"], ["abduction"], ["adduction"]],
};
const PLAN = {
  2: [
    ["full", "Corps entier A", 0],
    ["full", "Corps entier B", 1],
  ],
  3: [
    ["full", "Corps entier A", 0],
    ["full", "Corps entier B", 1],
    ["full", "Corps entier C", 2],
  ],
  4: [
    ["upper", "Haut du corps A", 0],
    ["lower", "Bas du corps A", 0],
    ["upper", "Haut du corps B", 1],
    ["lower", "Bas du corps B", 1],
  ],
};
PLAN[5] = [...PLAN[4], ["full", "Corps entier", 2]];
export function makeProgram({ days = 4, minutes = 60, level = "", avoid = [], gear = [] }) {
  const deb = level === "debut",
    cardio = minutes >= 60 ? 20 : minutes >= 45 ? 15 : 0,
    budget = minutes - cardio - 5,
    k0 = ["velo", "elliptique"].filter((k) => canCardio(k, gear)),
    kinds = k0.length ? k0 : ["marche"];
  return PLAN[Math.max(2, Math.min(5, days))].map(([kind, name, v], d) => {
    const used = new Set(),
      items = [];
    let t = 0;
    for (const pats of SLOTS[kind]) {
      // le plus stable d'abord ; la variante B ou C prend le suivant quand il existe
      const c = EXERCISES.filter(
        (e) => pats.includes(e.m) && canDo(e.id, gear) && !e.j.some((j) => avoid.includes(j)) && !used.has(e.id),
      ).sort((a, b) => RANK[b.eq] - RANK[a.eq] || pats.indexOf(a.m) - pats.indexOf(b.m));
      if (!c.length) continue;
      const e = c[Math.min(v, c.length - 1)],
        sets = deb ? (items.length < 3 ? 3 : 2) : items.length < 2 && minutes >= 75 ? 4 : 3,
        m = (sets * (45 + e.rest)) / 60;
      if (items.length >= 3 && t + m > budget + 3) break;
      used.add(e.id);
      items.push({ id: e.id, sets, min: e.min, max: e.max, rest: e.rest });
      t += m;
    }
    return { id: "p" + d, name, items, ...(cardio && kinds.length ? { cardio: { kind: kinds[d % kinds.length], min: cardio } } : {}) };
  });
}

// Défis à durée limitée. Le poids se juge sur la moyenne 7 jours, avec une cible fixée à un rythme sûr :
// aller plus vite ne rapporte rien de plus. Chaque défi réussi débloque une surprise cosmétique.
export const SAFE_PCT = 0.6; // % du poids par semaine
export const SURPRISES = ["item:casquette", "item:serviette", "skin:aurore", "item:ceinture", "item:laurier"];
export const CHAL = {
  kg: { name: "Poids", weeks: [4, 8, 12] },
  taille: { name: "Tour de taille", weeks: [6] },
  seances: { name: "Régularité", weeks: [4] },
  proteines: { name: "Protéines", weeks: [4] },
  liquides: { name: "Zéro calorie liquide", weeks: [4] },
};
// Nouveau défi : cible calculée à partir des données du jour. null si les données manquent.
export function chalNew(kind, weeks, d) {
  const end = addDays(d.today, weeks * 7),
    base = { id: kind + d.today, kind, start: d.today, end, weeks };
  if (kind === "kg") {
    if (!d.avg) return null;
    const loss = round((d.avg * SAFE_PCT * weeks) / 100, 1);
    return { ...base, from: round(d.avg, 1), target: round(d.avg - loss, 1), goal: loss };
  }
  if (kind === "taille") {
    if (!d.waist) return null;
    return { ...base, from: d.waist, target: round(d.waist - 2, 1), goal: 2 };
  }
  if (kind === "seances") return { ...base, goal: d.perWeek * weeks };
  if (kind === "proteines") return { ...base, goal: 5 * weeks };
  if (kind === "liquides") return { ...base, goal: Math.round(weeks * 7 * 0.7) }; // au moins 70 % des jours saisis, tous à zéro
  return null;
}
// État d'un défi : avancement de 0 à 1, valeur lisible, réussi, raté ou en cours
export function chalState(c, d) {
  const left = daysBetween(d.today, c.end),
    over = left < 0,
    inside = (x) => x >= c.start && x <= c.end;
  let k = 0,
    val = 0,
    fail = false;
  if (c.kind === "kg") {
    val = d.avgAt(c.end < d.today ? c.end : d.today);
    k = val === null ? 0 : (c.from - val) / (c.from - c.target);
  } else if (c.kind === "taille") {
    const w = d.waists.filter((x) => inside(x.date)).pop();
    val = w ? w.cm : null;
    k = val === null ? 0 : (c.from - val) / (c.from - c.target);
  } else if (c.kind === "seances") {
    val = new Set(d.sessions.filter(inside)).size;
    k = val / c.goal;
  } else if (c.kind === "proteines") {
    val = d.days.filter((x) => inside(x.date) && x.protein).length;
    k = val / c.goal;
  } else if (c.kind === "liquides") {
    const l = d.days.filter((x) => inside(x.date) && x.log);
    val = l.length;
    fail = l.some((x) => x.liq > 0);
    k = fail ? 0 : val / c.goal;
  }
  const won = !fail && k >= 1;
  return { k: Math.max(0, Math.min(1, k)), val, won, lost: !won && (fail || over), left: Math.max(0, left) };
}
export const surprise = (have) => SURPRISES.find((s) => !have.includes(s)) || null;
