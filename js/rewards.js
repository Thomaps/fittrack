// Objectifs, points et cadeaux. Tout est recalculé à partir des données : rien à tricher, rien à perdre à la restauration.
// Règle : on récompense la régularité. Jamais un poids perdu, un repas sauté ou des calories en moins.
import { weekStart, addDays } from "./engine.js";
export const PTS = { session: 50, log: 15, protein: 15, water: 5, weigh: 5, week: 30 };
export const STEPS = [0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500];
export const levelAt = (n) => (n <= STEPS.length ? STEPS[n - 1] : STEPS[STEPS.length - 1] + (n - STEPS.length) * 1000);
export const SKINS = {
  emeraude: ["Kilo", "#00694E"],
  cobalt: ["Disko", "#1F3FE0"],
  corail: ["Gourda", "#C8321B"],
  rose: ["Haltea", "#B3135A"],
  prune: ["Avo", "#6B1F7C"],
  nuit: ["Luna", "#13233A"],
  ambre: ["Champion", "#8A4B00"],
  aurore: ["Aurore", "#312E81"], // surprise de défi
};
export const FREE = ["emeraude", "cobalt", "corail"]; // au choix dès le départ
export const ITEMS = {
  bandeau: "Bandeau",
  lunettes: "Lunettes",
  medaille: "Médaille",
  cape: "Cape",
  couronne: "Couronne",
  casquette: "Casquette",
  serviette: "Serviette",
  ceinture: "Ceinture de champion",
  laurier: "Lauriers",
};
// niveau -> cadeau
export const GIFTS = {
  2: ["skin", "rose"],
  3: ["item", "bandeau"],
  4: ["skin", "prune"],
  5: ["item", "lunettes"],
  6: ["skin", "nuit"],
  7: ["item", "medaille"],
  8: ["skin", "ambre"],
  9: ["item", "cape"],
  10: ["item", "couronne"],
};
export const giftName = (l) => {
  const g = GIFTS[l];
  return !g ? "" : g[0] === "skin" ? `${SKINS[g[1]][0]} et son thème` : ITEMS[g[1]];
};
export const WEEK_DAYS = 5; // 5 jours sur 7 suffisent : la perfection n'est pas demandée

// sessions : [{date, min, prs, lifted}], days : [{date, log, protein, water}], weights : [{date}]
export function score({ sessions, days, weights, perWeek, today }) {
  const W = {},
    wk = (d) => {
      const k = weekStart(d);
      return (W[k] = W[k] || { s: 0, p: 0, l: 0 });
    },
    seen = new Set();
  let pts = 0;
  for (const x of sessions)
    if (!seen.has(x.date)) {
      seen.add(x.date);
      wk(x.date).s++;
    } // une séance comptée par jour
  for (const d of days) {
    const w = wk(d.date);
    if (d.log) {
      pts += PTS.log;
      w.l++;
    }
    if (d.protein) {
      pts += PTS.protein;
      w.p++;
    }
    if (d.water) pts += PTS.water;
  }
  pts += weights.length * PTS.weigh;
  const won = {};
  for (const [k, w] of Object.entries(W)) {
    pts += Math.min(5, w.s) * PTS.session;
    won[k] = w.s >= perWeek;
    pts += PTS.week * ((w.s >= perWeek) + (w.p >= WEEK_DAYS) + (w.l >= WEEK_DAYS));
  } // au-delà de 5 séances par semaine, aucun point : le repos compte
  let level = 1;
  while (pts >= levelAt(level + 1)) level++;
  const cur = weekStart(today);
  let streak = won[cur] ? 1 : 0,
    k = addDays(cur, -7);
  while (won[k]) {
    streak++;
    k = addDays(k, -7);
  }
  const c = W[cur] || { s: 0, p: 0, l: 0 },
    n = seen.size,
    tons = sessions.reduce((a, s) => a + (s.lifted || 0), 0) / 1000,
    prs = sessions.reduce((a, s) => a + (s.prs || 0), 0),
    best = Object.values(won).filter(Boolean).length,
    logs = days.filter((d) => d.log).length;
  const B = (id, label, v, goal) => ({ id, label, v: Math.min(v, goal), goal, ok: v >= goal });
  return {
    points: pts,
    level,
    from: levelAt(level),
    next: levelAt(level + 1),
    week: { sessions: [c.s, perWeek], protein: [c.p, WEEK_DAYS], log: [c.l, WEEK_DAYS] },
    streak,
    count: n,
    badges: [
      B("s1", "Première séance", n, 1),
      B("s10", "10 séances", n, 10),
      B("s25", "25 séances", n, 25),
      B("s50", "50 séances", n, 50),
      B("s100", "100 séances", n, 100),
      B("pr", "Premier record", prs, 1),
      B("pr10", "10 records", prs, 10),
      B("t50", "50 tonnes", tons, 50),
      B("t500", "500 tonnes", tons, 500),
      B("w1", "1 semaine réussie", best, 1),
      B("w4", "4 semaines réussies", best, 4),
      B("l30", "30 jours notés", logs, 30),
    ],
  };
}
export const pending = (level, opened) =>
  Object.keys(GIFTS)
    .map(Number)
    .filter((l) => l <= level && !opened.includes(l));
export const owned = (opened, kind) =>
  opened
    .map((l) => GIFTS[l])
    .filter((g) => g && g[0] === kind)
    .map((g) => g[1]);
