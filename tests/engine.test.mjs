import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../js/engine.js";
const near = (a, b, t = 0.5) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b}`);
const H = { sex: "H", age: 30, cm: 180, kg: 120, activity: "mixte" };
const opt = { deficitPct: 20, proteinPerFfm: 2.2, carbRest: 120, carbTrain: 170, training: false };

test("Mifflin et masse maigre, calculés à la main", () => {
  near(E.bmrMifflin(H), 1200 + 1125 - 150 + 5);
  near(E.bmi(120, 180), 37.04, 0.01);
  near(E.leanMass(H), (9270 * 120) / (6680 + 216 * 37.037), 0.01);
  near(E.leanMass(H), 75.8, 0.1);
  near(E.leanMass({ ...H, body: { device: { pct: 40, kg: 120 } } }), 72, 0.001);
  near(E.bmrKatch(72), 1925.2, 0.01);
});
test("objectifs : les macros redonnent les kcal", () => {
  for (const kg of [60, 90, 120, 160])
    for (const training of [true, false]) {
      const t = E.targets({ ...H, kg }, { ...opt, training });
      near(t.protein * 4 + t.carbs * 4 + t.fat * 9, t.kcal, 5);
      assert.ok(t.fat >= t.fatFloor && t.kcal >= t.floor - 5);
    }
});
test("objectifs : déficit plafonné et plancher respecté", () => {
  const a = E.targets(H, { ...opt, deficitPct: 60 }),
    b = E.targets(H, { ...opt, deficitPct: 25 });
  assert.equal(a.kcal, b.kcal);
  const c = E.targets({ ...H, activity: "assis" }, { ...opt, deficitPct: 25 });
  assert.ok(c.floored);
  near(c.kcal, c.floor, 5);
});
test("objectifs : la mesure remplace la théorie, bornée à ±30 %", () => {
  const t = E.targets(H, opt),
    m = E.targets(H, opt, { ok: true, tdee: t.tdee * 0.9 });
  near(m.tdee, t.tdee * 0.9);
  assert.equal(m.source, "measured");
  near(E.targets(H, opt, { ok: true, tdee: 900 }).tdee, t.tdee * 0.7);
});
test("dépense mesurée : retrouve une dépense connue", () => {
  const w = [],
    i = [];
  const d0 = "2026-01-05";
  for (let d = 0; d <= 40; d++) {
    const k = E.addDays(d0, d);
    w.push({ date: k, kg: 100 - (500 / 7700) * d });
    i.push({ date: k, kcal: 2000, complete: true });
  }
  const r = E.measuredTdee(w, i, E.addDays(d0, 40));
  assert.ok(r.ok);
  near(r.tdee, 2500, 1);
  assert.equal(E.measuredTdee(w.slice(0, 10), i.slice(0, 10), E.addDays(d0, 9)).ok, false);
  assert.equal(
    E.measuredTdee(
      w,
      i.filter((_, n) => n % 2),
      E.addDays(d0, 40),
    ).ok,
    false,
  );
  assert.equal(E.measuredTdee([], [], d0).ok, false);
});
test("dates : heure d'été, mois, semaine", () => {
  assert.equal(E.addDays("2026-03-28", 2), "2026-03-30");
  assert.equal(E.daysBetween("2026-03-28", "2026-03-30"), 2);
  assert.equal(E.addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(E.weekStart("2026-12-20"), "2026-12-14");
  assert.equal(E.weekStart("2026-12-14"), "2026-12-14");
});
test("moyenne 7 jours", () => {
  const w = [
    { date: "2026-01-01", kg: 200 },
    { date: "2026-01-05", kg: 100 },
    { date: "2026-01-11", kg: 98 },
  ];
  assert.deepEqual(E.avg7(w, "2026-01-11"), { kg: 99, n: 2 });
  assert.equal(E.avg7(w, "2025-01-01"), null);
});
test("1RM estimé", () => {
  near(E.e1rm(100, 10), 133.33, 0.01);
  near(E.e1rm(100, 10, "brzycki"), 133.33, 0.01);
  assert.equal(E.e1rm(100, 1), 100);
  assert.equal(E.e1rm(0, 5), null);
  assert.equal(E.e1rm(50, 40, "brzycki"), null);
  assert.equal(
    E.bestE1rm([
      { kg: 50, reps: 20, type: "N", done: true },
      { kg: 100, reps: 5, type: "W", done: true },
      { kg: 60, reps: 10, type: "N", done: true },
      { kg: 90, reps: 5, type: "N", done: false },
    ]),
    80,
  );
});
const S = (kg, reps, rir = 2, type = "N") => ({ kg, reps, rir, type, done: true }),
  X = { min: 8, max: 12, inc: 2.5 };
test("double progression", () => {
  assert.deepEqual(E.nextLoad([S(40, 12), S(40, 12)], X), { kg: 42.5, reps: 8, why: "up" });
  assert.equal(E.nextLoad([S(40, 12), S(40, 12, 0)], X).why, "hold");
  assert.deepEqual(E.nextLoad([S(40, 11), S(40, 9)], X), { kg: 40, reps: 10, why: "reps" });
  assert.deepEqual(E.nextLoad([S(40, 6), S(40, 5)], X), { kg: 37.5, reps: 8, why: "down" });
  assert.deepEqual(E.nextLoad([S(20, 12, 2, "W"), S(40, 12), S(30, 15, 0, "D")], X), { kg: 42.5, reps: 8, why: "up" });
  assert.equal(E.nextLoad([S(40, 12), S(35, 12)], X).why === "up", false);
  assert.equal(E.nextLoad([], X), null);
});
test("volume et séries par muscle", () => {
  assert.equal(E.volume([S(50, 10), S(20, 10, 2, "W")]), 500);
  const r = E.weeklySets(
    [{ date: "2026-01-06", exercises: [{ id: "a", sets: [S(1, 1), S(1, 1), S(1, 1, 1, "W")] }] }],
    { a: { muscle: "pecs", also: ["triceps"] } },
    "2026-01-05",
    "2026-01-11",
  );
  assert.deepEqual(r, { pecs: 2, triceps: 1 });
});
test("décharge : seulement si la force baisse ET l'énergie est basse", () => {
  const mk = (kg, i, en) => ({ start: i, check: { energy: en }, exercises: ["a", "b"].map((id) => ({ id, sets: [S(kg, 10)] })) });
  assert.equal(E.fatigue([mk(100, 1, 2), mk(95, 2, 2), mk(90, 3, 2)]).deload, true);
  assert.equal(E.fatigue([mk(100, 1, 4), mk(95, 2, 4), mk(90, 3, 4)]).deload, false);
  assert.equal(E.fatigue([mk(90, 1, 2), mk(95, 2, 2), mk(100, 3, 2)]).deload, false);
  assert.equal(E.fatigue([]).deload, false);
});
test("cardio", () => {
  near(E.cardioKcal({ kind: "velo", watts: 100, min: 30 }, 100, 2000), ((1080 + 350) / 1000) * 5 * 30);
  near(E.cardioKcal({ kind: "elliptique", min: 30 }, 100, 2400), 200);
  assert.equal(E.bikeMet(95), 6);
});
test("garde-fous", () => {
  const mk = (perDay, n = 40) => Array.from({ length: n }, (_, d) => ({ date: E.addDays("2026-01-05", d), kg: 120 - perDay * d }));
  const t = E.addDays("2026-01-05", 39);
  assert.equal(E.tooFast(mk(0.25), t), true);
  assert.equal(E.tooFast(mk(0.1), t), false);
  assert.equal(E.tooFast(mk(0.4, 15), E.addDays("2026-01-05", 14)), false);
  const i = mk(0).map((x) => ({ date: x.date, kcal: 2000, complete: true }));
  assert.equal(E.plateau(mk(0), i, t), true);
  assert.equal(E.plateau(mk(0.1), i, t), false);
  assert.equal(E.plateau(mk(0), [], t), false);
});
test("saisie", () => {
  assert.equal(E.parseNum("82,5"), 82.5);
  assert.equal(E.parseNum(""), null);
  assert.equal(E.parseNum("abc"), null);
  assert.equal(E.proteinDensity(20, 0), null);
  assert.equal(E.waterTarget(2000, 90), 2750);
});
