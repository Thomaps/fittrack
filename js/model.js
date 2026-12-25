// Relie les données stockées au moteur de calcul
import * as E from "./engine.js";
import { S, list, day, rev } from "./store.js";
import { EX, GEAR } from "./catalog.js";
import { canDo } from "./gym.js";
import * as Rw from "./rewards.js";
export const today = () => E.dayKey();
// Mémorise un résultat tant que les données n'ont pas changé
let seen = -1,
  memo = new Map();
export const once = (k, f) => {
  if (seen !== rev) {
    seen = rev;
    memo = new Map();
  }
  if (!memo.has(k)) memo.set(k, f());
  return memo.get(k);
};
export const weights = () => once("w", () => list("weights").sort((a, b) => (a.date < b.date ? -1 : 1)));
export const sessions = () => once("s", () => list("sessions").sort((a, b) => b.start - a.start));
export function currentKg(date = today()) {
  const a = E.avg7(weights(), date);
  if (a) return a.kg;
  const w = weights().filter((x) => x.date <= date);
  return w.length ? w[w.length - 1].kg : S.profile.startKg;
}
export const person = (date) => ({
  sex: S.profile.sex,
  age: new Date().getFullYear() - S.profile.birth,
  cm: S.profile.cm,
  body: S.profile.body,
  activity: S.profile.activity,
  kg: currentKg(date),
});
export const dayItems = (d) => Object.values(d.meals).flat();
// Un objet enregistré n'est jamais modifié sur place : son total reste valable tant que l'objet est le même
const perDoc = (f) => {
  const m = new WeakMap();
  return (d) => {
    let v = m.get(d);
    if (v === undefined) m.set(d, (v = f(d)));
    return v;
  };
};
export const dayTotals = perDoc((d) => E.sumItems(dayItems(d)));
// Journée comptée comme complète : tous les repas prévus ce jour-là sont saisis (d.n, 2 pour les anciennes journées), ou marquée complète à la main
export const isComplete = (d) =>
  d.complete === true || Array.from({ length: d.n || 2 }, (_, i) => d.meals["r" + (i + 1)]).every((m) => m && m.length > 0);
export const intakes = () =>
  once("i", () =>
    list("days").map((d) => {
      const t = dayTotals(d);
      return { date: d.date, kcal: t.kcal, p: t.p, complete: isComplete(d) };
    }),
  );
export const measured = (date = today()) => once("m" + date, () => E.measuredTdee(weights(), intakes(), date));
export const isTraining = (date) => {
  const d = day(date);
  return d.training !== null && d.training !== undefined
    ? d.training
    : sessions().some((s) => s.date === date) || !!(S.active && S.active.date === date);
};
export const goals = (date = today()) =>
  once("g" + date, () => E.targets(person(date), { ...S.settings, training: isTraining(date) }, S.settings.auto ? measured(date) : null));
export const trainMin = (date) =>
  sessions()
    .filter((s) => s.date === date)
    .reduce((a, s) => a + s.min, 0);
export const bmr = () => E.theoreticalNeeds(person()).bmr;
export const hasDrink = (d) => dayItems(d).filter((i) => i.liquid && i.kcal > 0);

export const gym = () => S.gyms.find((g) => g.id === S.settings.gym) || S.gyms[0];
export const usable = (id) => canDo(id, gym().gear);
// Charges disponibles pour un exercice dans la salle active
export function loadsFor(id) {
  const x = EX[id],
    g = gym(),
    m = g.machines[id] || {};
  if (m.list && m.list.length) return { list: m.list };
  const d = x.eq === "halteres" ? g.db : x.eq === "banc" ? { min: 20, step: 2.5 } : { step: x.inc };
  return { min: m.min ?? d.min, step: m.step ?? d.step, max: m.max ?? d.max };
}
// Charge soulevée : deux haltères comptent double, une assistance ne compte pas
export const lifted = (s) =>
  s.exercises.reduce((a, e) => {
    const x = EX[e.id];
    return a + (x && x.assist ? 0 : E.volume(e.sets) * (x && x.dual ? 2 : 1));
  }, 0);
const liftedDoc = perDoc(lifted);
// Dernière fois qu'un exercice a été fait, de préférence dans la même salle : deux machines ne se comparent pas
export function lastFor(id) {
  const f = (same) => {
    for (const s of sessions()) {
      if (same && s.gym && s.gym !== gym().id) continue;
      const e = s.exercises.find((x) => x.id === id && x.sets.some((q) => q.done && q.type !== "W"));
      if (e) return { date: s.date, sets: e.sets.filter((q) => q.done) };
    }
    return null;
  };
  return f(true) || f(false);
}
export const records = (id) =>
  once("r" + id, () => {
    let e1 = null,
      kg = null;
    for (const s of sessions())
      for (const x of s.exercises)
        if (x.id === id) {
          const v = EX[id] && EX[id].assist ? null : E.bestE1rm(x.sets, S.settings.formula);
          if (v && (!e1 || v > e1.v)) e1 = { v, date: s.date };
          for (const q of x.sets)
            if (q.done && q.type !== "W" && q.kg > 0 && (!kg || q.kg > kg.v)) kg = { v: q.kg, reps: q.reps, date: s.date };
        }
    return { e1, kg };
  });
export function nextDay() {
  const p = S.program,
    last = sessions().find((s) => p.some((d) => d.id === s.dayId));
  if (!last) return p[0];
  const n = Math.max(1, Math.min(p.length, S.settings.perWeek));
  const i = p.findIndex((d) => d.id === last.dayId);
  return p[(i + 1) % n] || p[0];
}
export function sessionKcal(s, min) {
  const cardio = s.cardio.filter((c) => c.done && c.min > 0),
    cm = cardio.reduce((a, c) => a + c.min, 0),
    kg = currentKg(),
    b = bmr();
  return Math.round(E.activeKcal(E.MET.strength, b, Math.max(0, min - cm)) + cardio.reduce((a, c) => a + E.cardioKcal(c, kg, b), 0));
}
export const nameOf = (id) => (EX[id] ? EX[id].name : id);

// Moyenne 7 jours de toutes les pesées, en un seul passage
export const trend = () =>
  once("t", () => {
    const w = weights(),
      o = [];
    let i = 0,
      sum = 0;
    w.forEach((x, j) => {
      sum += x.kg;
      const from = E.addDays(x.date, -6);
      while (w[i].date < from) sum -= w[i++].kg;
      o.push({ date: x.date, kg: x.kg, avg: sum / (j - i + 1) });
    });
    return o;
  });
export function week(start) {
  const end = E.addDays(start, 6),
    to = end > today() ? today() : end,
    ss = sessions().filter((s) => s.date >= start && s.date <= end),
    w = weights();
  const ins = intakes().filter((i) => i.complete && i.date >= start && i.date <= end),
    a = E.avg7(w, to),
    b = E.avg7(w, E.addDays(to, -7));
  const ms = list("measures")
      .filter((m) => m.waist)
      .sort((x, y) => (x.date < y.date ? -1 : 1)),
    mNow = ms.filter((m) => m.date <= end).pop(),
    mOld = ms.filter((m) => m.date < start).pop();
  return {
    start,
    end,
    count: ss.length,
    min: ss.reduce((x, s) => x + s.min, 0),
    volume: ss.reduce((x, s) => x + liftedDoc(s), 0),
    days: ins.length,
    kcal: ins.length ? ins.reduce((x, i) => x + i.kcal, 0) / ins.length : null,
    protein: ins.length ? ins.reduce((x, i) => x + i.p, 0) / ins.length : null,
    avg: a,
    delta: a && b ? a.kg - b.kg : null,
    waist: mNow ? mNow.waist : null,
    waistDelta: mNow && mOld && mNow !== mOld ? mNow.waist - mOld.waist : null,
    sets: E.weeklySets(sessions(), EX, start, end),
  };
}
// La fatigue ne dépend que des séances : on la garde tant que les mêmes séances (mêmes documents) sont là
let fat = { docs: [], formula: null, f: null };
function fatigueOf(ss) {
  if (fat.f && fat.formula === S.settings.formula && fat.docs.length === ss.length && ss.every((s, i) => s === fat.docs[i])) return fat.f;
  const f = E.fatigue(
    ss.map((s) => ({ ...s, exercises: s.exercises.filter((e) => !EX[e.id] || !EX[e.id].assist) })),
    S.settings.formula,
  );
  fat = { docs: ss.slice(), formula: S.settings.formula, f };
  return f;
}
export const alerts = () =>
  once("a" + today(), () => {
    const w = weights(),
      t = today(),
      out = [],
      rate = E.weeklyRate(w, t),
      m = measured();
    if (E.tooFast(w, t))
      out.push({
        bad: true,
        t: "Perte rapide",
        x: `${Math.abs(rate.pct).toFixed(1).replace(".", ",")} % du poids par semaine sur 14 jours. Au-delà de 1 %, le risque de perdre du muscle augmente. Remonte les apports de 150 à 250 kcal par jour, et parles-en à ton médecin si le rythme persiste ou si tu as des vertiges, un malaise ou une fatigue inhabituelle.`,
      });
    if (S.settings.deficitPct > 0 && E.plateau(w, intakes(), t))
      out.push({
        t: "Plateau sur 3 semaines",
        x: "La moyenne 7 jours a baissé de moins de 0,5 % en 21 jours avec un journal rempli. Vérifie d'abord les portions et les huiles. Ensuite seulement, augmente le déficit de 5 points dans les réglages.",
      });
    const f = fatigueOf(sessions());
    if (f.deload)
      out.push({
        deload: true,
        t: "Décharge à envisager",
        x: `Force en baisse sur 3 séances (${f.down.map(nameOf).join(", ")}) et énergie moyenne de ${f.energy.toFixed(1).replace(".", ",")} sur 5. Une semaine à 60 % des séries habituelles, charges inchangées, suffit en général.`,
      });
    return { out, rate, m };
  });

// Texte à coller dans Claude : données exactes, calculées ici
// Points et objectifs. pt et wt : cibles du jour, notées au moment de la saisie
// Lignes du score mises en cache par document : une saisie ne recalcule que le jour touché
const rowCache = new WeakMap();
function dayRow(d, p0) {
  const k = p0 + ":" + S.settings.water + ":" + S.settings.meals,
    c = rowCache.get(d);
  if (c && c.k === k) return c.r;
  const t = dayTotals(d),
    r = { date: d.date, log: isComplete(d), protein: t.p >= 0.9 * (d.pt || p0), water: d.water >= (d.wt || S.settings.water) };
  rowCache.set(d, { k, r });
  return r;
}
function sesRow(s) {
  let r = rowCache.get(s);
  if (!r) rowCache.set(s, (r = { date: s.date, prs: (s.prs || []).length, lifted: liftedDoc(s) }));
  return r;
}
export const score = () =>
  once("sc" + today(), () => {
    const p0 = goals().protein;
    return Rw.score({
      perWeek: S.settings.perWeek,
      today: today(),
      weights: weights(),
      sessions: sessions().map(sesRow),
      days: list("days").map((d) => dayRow(d, p0)),
    });
  });
export const gearNames = () => {
  const g = gym().gear;
  return Object.values(GEAR)
    .flatMap((q) => Object.entries(q))
    .filter(([k]) => g.includes(k))
    .map(([, l]) => l);
};
export function claudeContext(weekly) {
  const g = goals(),
    p = person(),
    d = day(today()),
    tot = dayTotals(d),
    w = weights(),
    wk = week(E.weekStart(today())),
    n = (v, k = 0) => (v === null || v === undefined ? "non mesuré" : E.round(v, k).toString().replace(".", ","));
  const L = [
    "Données FitTrack du " + new Date().toLocaleString("fr-FR") + " (calculées par l'app, ne pas recalculer).",
    "",
    `Profil : ${p.sex === "F" ? "femme" : "homme"}, ${p.age} ans, ${p.cm} cm. Poids moyen 7 jours : ${n(p.kg, 1)} kg. Poids cible : ${n(S.profile.targetKg)} kg. Masse maigre estimée : ${n(g.ffm)} kg.`,
    `Salle : ${gym().name}. Matériel : ${gearNames().join(", ") || "aucun"}.`,
    `Objectif du jour (${isTraining(today()) ? "entraînement" : "repos"}) : ${g.kcal} kcal, P ${g.protein} g, G max ${g.carbs} g, L ${g.fat} g. Dépense retenue : ${n(g.tdee)} kcal (${g.source === "measured" ? "mesurée" : "théorique"}).`,
    `Reste aujourd'hui : ${n(g.kcal - tot.kcal)} kcal, P ${n(g.protein - tot.p)} g, G ${n(g.carbs - tot.c)} g, L ${n(g.fat - tot.f)} g.`,
    `Règles : ${S.settings.meals} repas par jour, protéines élevées, glucides limités, aucune calorie liquide.`,
    "",
    `Semaine en cours : ${wk.count} séance(s), ${wk.days} jour(s) complets, moyenne ${n(wk.kcal)} kcal et ${n(wk.protein)} g de protéines, poids ${wk.delta === null ? "sans comparaison" : n(wk.delta, 1) + " kg sur 7 jours"}, tour de taille ${n(wk.waist, 1)}${wk.waist ? " cm" : ""}.`,
    `Pesées récentes : ${
      w
        .slice(-14)
        .map((x) => x.date.slice(5) + " " + n(x.kg, 1))
        .join(", ") || "aucune"
    }.`,
    "",
    "Trois dernières séances :",
  ];
  for (const s of sessions().slice(0, 3)) {
    L.push(
      `- ${s.date} ${s.name}, ${s.min} min${s.check && s.check.energy ? `, énergie ${s.check.energy}/5` : ""}${s.check && s.check.pains.length ? `, gêne : ${s.check.pains.join(", ")}` : ""}`,
    );
    for (const e of s.exercises) {
      const q = e.sets.filter((z) => z.done && z.type !== "W");
      if (q.length)
        L.push(
          `  ${nameOf(e.id)} : ${q.map((z) => `${n(z.kg || 0, 2)}×${z.reps}${z.rir !== null && z.rir !== undefined ? ` (RIR ${z.rir})` : ""}`).join(", ")}`,
        );
    }
  }
  L.push(
    "",
    `Programme : ${S.program.map((x) => `${x.name} (${x.items.map((i) => nameOf(i.id)).join(", ")})`).join(" ; ")}.`,
    "Prochaine séance : " + nextDay().name + ".",
    "",
    weekly
      ? "Fais mon bilan de la semaine en 5 points courts : séances faites par rapport au prévu, progression des charges, poids (moyenne 7 jours), protéines et énergie, puis un seul ajustement pour la semaine suivante, seulement si les données le justifient. Dis-moi quand les données sont insuffisantes. N'invente aucun chiffre."
      : "Ma question : ",
  );
  return L.join("\n");
}
// Données des défis : moyenne 7 jours à une date, séances, journées, tours de taille
const chalCache = new WeakMap();
export const chalData = () =>
  once("cd" + today(), () => {
    const w = weights(),
      p0 = goals().protein,
      avgAt = (date) => {
        const a = E.avg7(w, date);
        return a && a.n >= 3 ? a.kg : null;
      };
    const waists = list("measures")
        .filter((m) => m.waist)
        .sort((a, b) => (a.date < b.date ? -1 : 1))
        .map((m) => ({ date: m.date, cm: m.waist })),
      lw = waists[waists.length - 1];
    return {
      today: today(),
      perWeek: S.settings.perWeek,
      avg: avgAt(today()),
      avgAt,
      waist: lw && E.daysBetween(lw.date, today()) <= 14 ? lw.cm : null,
      waists,
      sessions: sessions().map((s) => s.date),
      days: list("days").map((d) => {
        const c = chalCache.get(d);
        if (c && c.p0 === p0) return c.r;
        const r = { date: d.date, log: isComplete(d), protein: dayTotals(d).p >= 0.9 * (d.pt || p0), liq: E.sumItems(hasDrink(d)).kcal };
        chalCache.set(d, { p0, r });
        return r;
      }),
    };
  });
