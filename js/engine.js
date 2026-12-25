// Moteur de calcul : fonctions pures, sans accès à l'écran ni au stockage.
// Chaque formule est citée. Aucune IA n'intervient ici.

export const KCAL_PER_KG = 7700; // énergie d'1 kg de masse grasse corporelle (approximation usuelle)
const DAY = 86400000;

export const round = (v, d = 0) => {
  const k = 10 ** d;
  return Math.round((v + Number.EPSILON) * k) / k;
};
export const dayKey = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
// Midi local : évite les décalages d'heure d'été quand on compte des jours
export const keyTime = (k) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d, 12).getTime();
};
export const addDays = (k, n) => {
  const [y, m, d] = k.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12).getTime());
};
export const daysBetween = (a, b) => Math.round((keyTime(b) - keyTime(a)) / DAY);
// Lundi de la semaine de la date donnée
const WS = new Map(); // une date ne change jamais de semaine : on garde la réponse
export const weekStart = (k) => {
  let r = WS.get(k);
  if (r === undefined) {
    r = addDays(k, -((new Date(keyTime(k)).getDay() + 6) % 7));
    if (WS.size > 4000) WS.clear();
    WS.set(k, r);
  }
  return r;
};
export const parseNum = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).trim().replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

// ---------- Besoins ----------
export const bmi = (kg, cm) => kg / (cm / 100) ** 2;

// Mifflin-St Jeor (1990)
export const bmrMifflin = ({ sex, age, cm, kg }) => 10 * kg + 6.25 * cm - 5 * age + (sex === "F" ? -161 : 5);

// Masse maigre de base : Janmahasatian (2005), à partir du poids, de la taille et du sexe
export const leanFormula = ({ sex, cm, kg }) =>
  sex === "F" ? (9270 * kg) / (8780 + 244 * bmi(kg, cm)) : (9270 * kg) / (6680 + 216 * bmi(kg, cm));
// Mesure prise à un autre poids : on suppose que 25 % de la variation depuis est de la masse maigre
const LEAN_SHARE = 0.25;
export const leanFrom = (m, kg) => m.kg * (1 - m.pct / 100) + LEAN_SHARE * (kg - m.kg);
// Sources retenues et poids de chacune. Une mesure d'appareil remplace tout, la photo compte moitié moins que le mètre.
export function leanSources(p) {
  const b = p.body || {};
  if (b.device) return [{ k: "device", ffm: leanFrom(b.device, p.kg), w: 1 }];
  const o = [{ k: "formula", ffm: leanFormula(p), w: 1 }];
  if (b.tape) o.push({ k: "tape", ffm: leanFrom(b.tape, p.kg), w: 1 });
  if (b.photo) o.push({ k: "photo", ffm: leanFrom(b.photo, p.kg), w: 0.5 });
  return o;
}
export function leanMass(p) {
  const s = leanSources(p),
    v = s.reduce((a, x) => a + x.ffm * x.w, 0) / s.reduce((a, x) => a + x.w, 0);
  return Math.min(p.kg * 0.96, Math.max(p.kg * 0.3, v));
}
// Masse grasse au mètre ruban : US Navy, Hodgdon et Beckett (1984), en cm
export function tapeFat({ sex, cm, neck, waist, hip }) {
  const g = sex === "F" ? waist + hip - neck : waist - neck;
  if (!(g > 0)) return null;
  const v =
    sex === "F"
      ? 495 / (1.29579 - 0.35004 * Math.log10(g) + 0.221 * Math.log10(cm)) - 450
      : 495 / (1.0324 - 0.19077 * Math.log10(g) + 0.15456 * Math.log10(cm)) - 450;
  return v >= 3 && v <= 70 ? v : null;
}
// Katch-McArdle : dépense de repos à partir de la masse maigre
export const bmrKatch = (ffm) => 370 + 21.6 * ffm;

export const ACTIVITY = { assis: 1.2, mixte: 1.35, actif: 1.5 };

export function theoreticalNeeds(p) {
  const ffm = leanMass(p),
    mifflin = bmrMifflin(p),
    katch = bmrKatch(ffm),
    f = ACTIVITY[p.activity] || 1.35;
  const bmr = (mifflin + katch) / 2;
  return { ffm, mifflin, katch, bmr, factor: f, tdee: bmr * f, low: Math.min(mifflin, katch) * f, high: Math.max(mifflin, katch) * f };
}

// Pente en kg/jour par régression linéaire sur [{date, kg}]
export function slope(points) {
  const n = points.length;
  if (n < 2) return null;
  const x = points.map((p) => daysBetween(points[0].date, p.date)),
    y = points.map((p) => p.kg);
  const mx = x.reduce((a, b) => a + b, 0) / n,
    my = y.reduce((a, b) => a + b, 0) / n;
  let a = 0,
    b = 0;
  for (let i = 0; i < n; i++) {
    a += (x[i] - mx) * (y[i] - my);
    b += (x[i] - mx) ** 2;
  }
  return b ? a / b : null;
}

// Moyenne des pesées des 7 jours se terminant à `date`
export function avg7(weights, date) {
  const from = addDays(date, -6),
    w = weights.filter((x) => x.date >= from && x.date <= date);
  return w.length ? { kg: w.reduce((s, x) => s + x.kg, 0) / w.length, n: w.length } : null;
}

// Dépense mesurée = apports moyens − variation de poids × 7700.
// Les 7 premiers jours de suivi sont exclus : l'eau et le glycogène y faussent la pente.
// intakes : [{date, kcal, complete}]
export function measuredTdee(weights, intakes, today) {
  const ws = [...weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!ws.length) return { ok: false, days: 0, weighs: 0, logged: 0 };
  let from = addDays(today, -28);
  const start = addDays(ws[0].date, 7);
  if (start > from) from = start;
  const w = ws.filter((x) => x.date >= from && x.date <= today);
  // aujourd'hui est exclu des apports : la journée n'est pas finie
  const i = intakes.filter((x) => x.complete && x.date >= from && x.date < today);
  const days = Math.max(0, daysBetween(from, today));
  const res = { ok: false, days, weighs: w.length, logged: i.length, from };
  if (days < 14 || w.length < 8 || i.length < days * 0.75 || daysBetween(w[0].date, w[w.length - 1].date) < 12) return res;
  const s = slope(w),
    intake = i.reduce((a, x) => a + x.kcal, 0) / i.length,
    tdee = intake - s * KCAL_PER_KG;
  if (!(tdee > 800 && tdee < 7000)) return res;
  return { ...res, ok: true, tdee, intake, slope: s };
}

export const MAX_DEFICIT = 25; // % de la dépense

// p : profil ; opt : {deficitPct, proteinPerFfm, carbRest, carbTrain, training}; measured : résultat de measuredTdee
export function targets(p, opt, measured) {
  const t = theoreticalNeeds(p);
  // Une mesure s'écartant de plus de 30 % de la théorie trahit surtout un journal incomplet : elle est bornée.
  const source = measured && measured.ok ? "measured" : "theory";
  const tdee = source === "measured" ? Math.min(t.tdee * 1.3, Math.max(t.tdee * 0.7, measured.tdee)) : t.tdee;
  const pct = Math.max(-15, Math.min(MAX_DEFICIT, opt.deficitPct));
  const raw = tdee * (1 - pct / 100);
  // Plancher : jamais sous la dépense de repos estimée la plus basse, ni sous 1500 (H) / 1200 (F) kcal
  const floor = Math.max(Math.min(t.mifflin, t.katch), p.sex === "F" ? 1200 : 1500);
  const kcal = Math.round(Math.max(raw, floor) / 10) * 10;
  const g = opt.proteinPerFfm,
    protein = Math.round(t.ffm * g);
  const fatFloor = Math.round((kcal * 0.2) / 9); // 20 % de l'énergie : bas de la fourchette EFSA
  const carbCap = opt.training ? opt.carbTrain : opt.carbRest;
  const maxCarb = Math.max(0, Math.floor((kcal - protein * 4 - fatFloor * 9) / 4));
  const carbs = Math.min(carbCap, maxCarb);
  const fat = Math.max(fatFloor, Math.round((kcal - protein * 4 - carbs * 4) / 9));
  const deficit = tdee - kcal;
  return {
    ...t,
    source,
    tdee,
    kcal,
    floor,
    floored: raw < floor,
    protein,
    proteinLow: Math.round(t.ffm * 1.8),
    proteinHigh: Math.round(t.ffm * 2.6),
    carbs,
    fat,
    fatFloor,
    deficit,
    weekly: (deficit * 7) / KCAL_PER_KG,
  };
}

// g de protéines pour 100 kcal
export const proteinDensity = (p, kcal) => (kcal > 0 ? (p / kcal) * 100 : null);

export function sumItems(items) {
  const t = { kcal: 0, p: 0, c: 0, f: 0 };
  for (const i of items) {
    t.kcal += i.kcal;
    t.p += i.p;
    t.c += i.c;
    t.f += i.f;
  }
  return t;
}
export const portion = (per100, g) => ({
  kcal: round((per100.kcal * g) / 100),
  p: round((per100.p * g) / 100, 1),
  c: round((per100.c * g) / 100, 1),
  f: round((per100.f * g) / 100, 1),
});

// ---------- Force ----------
export function e1rm(kg, reps, formula = "epley") {
  if (!(kg > 0) || !(reps > 0)) return null;
  if (reps === 1) return kg;
  if (formula === "brzycki") return reps < 37 ? (kg * 36) / (37 - reps) : null;
  return kg * (1 + reps / 30);
}
const worked = (sets) => (sets || []).filter((s) => s.done && s.type !== "W" && s.reps > 0);
const plain = (sets) => worked(sets).filter((s) => s.type === "N");

export function bestE1rm(sets, formula) {
  // Au-delà de 12 répétitions l'extrapolation devient trop imprécise : ces séries sont ignorées
  let b = null;
  for (const s of worked(sets)) {
    if (s.reps > 12) continue;
    const v = e1rm(s.kg, s.reps, formula);
    if (v && (!b || v > b)) b = v;
  }
  return b;
}
export const volume = (sets) => worked(sets).reduce((a, s) => a + (s.kg || 0) * s.reps, 0);

// Charges réellement disponibles. spec : {list} (valeurs exactes) ou {min, step, max} ; sans min, on ajoute simplement le palier.
// dir : 1 = la suivante, -1 = la précédente, 0 = la plus proche. Renvoie la charge inchangée s'il n'y en a pas d'autre.
export function pickLoad(spec, kg, dir) {
  const e = 1e-6;
  let v;
  if (spec.list && spec.list.length) {
    const l = spec.list;
    v =
      dir > 0
        ? l.find((x) => x > kg + e)
        : dir < 0
          ? l.filter((x) => x < kg - e).pop()
          : l.reduce((a, x) => (Math.abs(x - kg) < Math.abs(a - kg) ? x : a), l[0]);
    return v === undefined ? kg : v;
  }
  const st = spec.step > 0 ? spec.step : 2.5,
    max = spec.max ?? Infinity;
  if (spec.min === null || spec.min === undefined) {
    v = dir > 0 ? kg + st : dir < 0 ? kg - st : Math.round(kg / st) * st;
    if (v > max + e || v < 0) return kg;
    return round(v, 2);
  }
  const n = (kg - spec.min) / st,
    k = dir > 0 ? Math.floor(n + e) + 1 : dir < 0 ? Math.ceil(n - e) - 1 : Math.round(n);
  v = spec.min + Math.max(0, k) * st;
  if (dir > 0 && v > max + e) return kg;
  if (dir < 0 && k < 0) return kg;
  return round(Math.min(v, max), 2);
}
export function loadsPreview(spec, n = 8) {
  if (spec.list && spec.list.length) return spec.list.slice(0, n);
  const o = [];
  let v = spec.min ?? spec.step;
  while (o.length < n && v <= (spec.max ?? Infinity) + 1e-6) {
    o.push(round(v, 2));
    v += spec.step;
  }
  return o;
}
export const parseLoads = (t) =>
  [
    ...new Set(
      String(t || "")
        .split(/[;\s]+|,(?=\s)|,(?!\d)/)
        .flatMap((x) => (x.split(",").length > 2 ? x.split(",") : [x]))
        .map(parseNum)
        .filter((v) => v !== null && v > 0 && v <= 1000),
    ),
  ].sort((a, b) => a - b);

// Double progression. last : séries de la dernière séance ; x : {min, max, loads, assist}
// assist : la charge est une assistance (tractions assistées), progresser veut dire la réduire.
export function nextLoad(last, x) {
  const w = plain(last);
  if (!w.length) return null;
  const loads = x.loads || { step: x.inc },
    dir = x.assist ? -1 : 1,
    all = w.map((s) => s.kg || 0),
    kg = x.assist ? Math.min(...all) : Math.max(...all),
    top = w.filter((s) => (s.kg || 0) === kg),
    low = Math.min(...top.map((s) => s.reps));
  const allMax = w.length === top.length && top.every((s) => s.reps >= x.max),
    easy = top.every((s) => s.rir === null || s.rir === undefined || s.rir >= 1);
  if (allMax && easy) {
    const v = kg > 0 ? pickLoad(loads, kg, dir) : kg;
    return v !== kg ? { kg: v, reps: x.min, why: "up" } : { kg, reps: low + 1, why: "reps" };
  }
  if (allMax) return { kg, reps: x.max, why: "hold" };
  if (top.filter((s) => s.reps < x.min).length > top.length / 2 && kg > 0) {
    const v = pickLoad(loads, kg, -dir);
    if (v !== kg) return { kg: v, reps: x.min, why: "down" };
  }
  return { kg, reps: Math.min(x.max, low + 1), why: "reps" };
}

// Séries effectives par muscle : 1 pour le muscle principal, 0,5 pour les secondaires
export function weeklySets(sessions, catalog, from, to) {
  const out = {};
  for (const s of sessions)
    if (s.date >= from && s.date <= to)
      for (const e of s.exercises) {
        const x = catalog[e.id];
        if (!x) continue;
        const n = worked(e.sets).length;
        if (!n) continue;
        out[x.muscle] = (out[x.muscle] || 0) + n;
        for (const m of x.also || []) out[m] = (out[m] || 0) + n * 0.5;
      }
  return out;
}

// Baisse de force sur 3 séances + énergie basse déclarée => décharge à envisager
export function fatigue(sessions, formula) {
  const last = [...sessions].sort((a, b) => b.start - a.start),
    hist = {};
  for (const s of last)
    for (const e of s.exercises) {
      const v = bestE1rm(e.sets, formula);
      if (v) (hist[e.id] = hist[e.id] || []).push(v);
    }
  const followed = Object.entries(hist).filter(([, h]) => h.length >= 3);
  const down = followed.filter(([, h]) => h[0] < h[1] && h[1] < h[2] && h[0] <= h[2] * 0.95).map(([id]) => id);
  const en = last
    .filter((s) => s.check && s.check.energy)
    .slice(0, 3)
    .map((s) => s.check.energy);
  const energy = en.length === 3 ? en.reduce((a, b) => a + b, 0) / 3 : null;
  return { down, energy, deload: down.length >= 2 && energy !== null && energy <= 2.5 };
}

// ---------- Dépense (estimations) ----------
// Compendium of Physical Activities 2024 (codes 02054, 02048, 02049, 01210 à 01244)
export const MET = {
  strength: 3.5,
  elliptique: { leger: 4, modere: 5, intense: 9 },
  velo: { leger: 4, modere: 6, intense: 8 },
  marche: { leger: 3, modere: 3.5, intense: 4.5 },
};
export function bikeMet(w) {
  const t = [
    [30, 3.5],
    [50, 4],
    [60, 5],
    [80, 5.8],
    [100, 6],
    [125, 6.8],
    [150, 8],
    [199, 10.3],
    [229, 10.8],
    [250, 12.5],
  ];
  for (const [max, m] of t) if (w <= max) return m;
  return 13.8;
}
// Dépense au-delà du repos : (MET − 1) × dépense de repos horaire × durée.
export const activeKcal = (met, bmr, min) => Math.max(0, ((met - 1) * bmr * min) / 1440);
export function cardioKcal(c, kg, bmr) {
  // Vélo avec watts : équation ACSM (VO2 = 10,8 × W / kg + 7), repos (3,5) retiré, 5 kcal par litre d'O2
  if (c.kind === "velo" && c.watts > 0) return ((10.8 * c.watts + 3.5 * kg) / 1000) * 5 * c.min;
  return activeKcal((MET[c.kind] || MET.velo)[c.effort || "modere"], bmr, c.min);
}

// ---------- Tendance et garde-fous ----------
// Rythme hebdomadaire entre deux moyennes 7 jours espacées de 14 jours
export function weeklyRate(weights, today) {
  const a = avg7(weights, addDays(today, -14)),
    b = avg7(weights, today);
  if (!a || !b || a.n < 3 || b.n < 3) return null;
  return { kg: (b.kg - a.kg) / 2, pct: ((b.kg - a.kg) / 2 / a.kg) * 100, now: b.kg };
}
// Alerte : plus de 1 % du poids par semaine, une fois passées les 3 premières semaines (perte d'eau)
export function tooFast(weights, today) {
  if (!weights.length) return false;
  const first = weights.reduce((m, x) => (x.date < m ? x.date : m), weights[0].date);
  const r = weeklyRate(weights, today);
  return !!r && daysBetween(first, today) >= 21 && r.pct < -1;
}
// Plateau : moins de 0,5 % de variation entre deux moyennes 7 jours espacées de 21 jours, journal rempli à 75 %
export function plateau(weights, intakes, today) {
  const a = avg7(weights, addDays(today, -21)),
    b = avg7(weights, today);
  if (!a || !b || a.n < 3 || b.n < 3) return false;
  const logged = intakes.filter((x) => x.complete && x.date >= addDays(today, -21) && x.date < today).length;
  return logged >= 16 && (b.kg - a.kg) / a.kg > -0.005;
}
export const waterTarget = (base, trainingMin) => base + Math.round(((trainingMin / 60) * 500) / 50) * 50;
