import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../js/plus.js";
test("reprise : après 10 jours d'arrêt, pendant 7 jours", () => {
  assert.equal(P.repriseFrom([], "2026-12-20"), null);
  assert.equal(P.repriseFrom([{ date: "2026-12-12" }], "2026-12-20"), null);
  assert.equal(P.repriseFrom([{ date: "2026-12-05" }], "2026-12-20"), "2026-12-20");
  assert.equal(P.repriseFrom([{ date: "2026-12-20", backFrom: "2026-12-20" }], "2026-12-24"), "2026-12-20");
  assert.equal(P.repriseFrom([{ date: "2026-12-24", backFrom: "2026-12-20" }], "2026-12-27"), null);
  assert.equal(P.repriseLoad(50, { step: 5 }), 40);
  assert.equal(P.repriseLoad(52.5, { min: 2, step: 2, max: 40 }), 40);
  assert.equal(P.repriseLoad(10, { list: [5, 10, 15] }), 10);
  assert.equal(P.repriseLoad(20, { step: 5 }, true), 25);
  assert.equal(P.repriseLoad(0, { step: 5 }), 0);
});
test("séance courte : 30 minutes, 3 séries au plus, 2 exercices minimum", () => {
  const it = (sets, rest) => ({ id: "x", sets, rest }),
    r = P.shortItems([it(4, 120), it(4, 120), it(3, 90), it(3, 60), it(3, 60)]);
  assert.ok(r.min <= 30 && r.items.length >= 2);
  assert.ok(r.items.every((i) => i.sets <= 3));
  assert.equal(P.shortItems([it(5, 300), it(5, 300), it(3, 60)]).items.length, 2);
});
test("compléter : sans dépasser protéines, calories, glucides ; jamais une boisson", () => {
  const skyr = { name: "Skyr", kcal: 60, p: 11, c: 4, f: 0 },
    riz = { name: "Riz", kcal: 130, p: 3, c: 28, f: 0 },
    lait = { name: "Lait", kcal: 46, p: 3.4, c: 5, f: 1.5, liquid: true };
  const r = P.fill([skyr, riz, lait], { p: 30, kcal: 400, c: 20 });
  assert.equal(r.length, 1);
  assert.equal(r[0].g, 250);
  assert.ok(r[0].p <= 30 && r[0].kcal <= 400);
  assert.equal(P.fill([skyr], { p: 30, kcal: 20, c: 50 }).length, 0);
});
test("défi : seulement prénom, semaine et nombre de séances", () => {
  const t = P.defiText("Thomas|x", "2026-12-14", 4);
  assert.deepEqual(P.defiRead("bla " + t), { name: "Thomas x", week: "2026-12-14", n: 4 });
  assert.equal(P.defiRead("FITDEFI|A|2026-12-14|99"), null);
  assert.equal(P.defiRead("rien"), null);
});
import { ALL_GEAR, EX } from "../js/catalog.js";
test("programme sur mesure : jours, durée, articulations ménagées", () => {
  for (const days of [2, 3, 4, 5])
    for (const minutes of [30, 45, 60, 90]) {
      const p = P.makeProgram({ days, minutes, gear: ALL_GEAR, avoid: ["genoux"] });
      assert.equal(p.length, days);
      for (const d of p) {
        assert.ok(d.items.length >= 3, d.name);
        assert.ok(
          d.items.every((i) => !EX[i.id].j.includes("genoux")),
          d.name,
        );
        assert.equal(new Set(d.items.map((i) => i.id)).size, d.items.length);
        const t = d.items.reduce((a, i) => a + (i.sets * (45 + i.rest)) / 60, 0) + (d.cardio ? d.cardio.min : 0);
        assert.ok(t <= minutes + 12, `${d.name} ${minutes} min : ${t}`);
      }
    }
  const a = P.makeProgram({ days: 3, minutes: 60, level: "debut", gear: ALL_GEAR });
  assert.notDeepEqual(
    a[0].items.map((i) => i.id),
    a[1].items.map((i) => i.id),
  );
  assert.ok(a[0].items.every((i) => i.sets <= 3));
  const h = P.makeProgram({ days: 4, minutes: 45, gear: ["halteres", "banc"] });
  assert.ok(h.every((d) => d.items.every((i) => ["halteres", "banc", "corps"].includes(EX[i.id].eq))));
});

test("défis : cible de poids au rythme sûr, réussite, échec, surprise", async () => {
  const { chalNew, chalState, surprise, SURPRISES } = await import("../js/plus.js");
  const d = { today: "2026-12-01", avg: 150, perWeek: 4, waist: null, waists: [], sessions: [], days: [], avgAt: () => 150 };
  const c = chalNew("kg", 4, d);
  assert.equal(c.goal, 3.6); // 150 × 0,6 % × 4
  assert.equal(c.target, 146.4);
  assert.equal(c.end, "2026-12-29");
  assert.equal(chalNew("taille", 6, d), null);
  assert.equal(chalNew("kg", 4, { ...d, avg: null }), null);
  let st = chalState(c, { ...d, today: "2026-12-15", avgAt: () => 148.2 });
  assert.ok(Math.abs(st.k - 0.5) < 1e-9);
  assert.equal(st.won, false);
  assert.equal(st.lost, false);
  st = chalState(c, { ...d, today: "2026-12-20", avgAt: () => 146.3 });
  assert.equal(st.won, true);
  st = chalState(c, { ...d, today: "2027-01-02", avgAt: (x) => (x === "2026-12-29" ? 147 : 140) });
  assert.equal(st.lost, true); // jugé à la date de fin, pas après
  const s = chalNew("seances", 4, d);
  assert.equal(s.goal, 16);
  const liq = chalNew("liquides", 4, d);
  const days = [
    { date: "2026-12-02", log: true, liq: 0 },
    { date: "2026-12-03", log: true, liq: 120 },
  ];
  assert.equal(chalState(liq, { ...d, today: "2026-12-04", days }).lost, true);
  assert.equal(surprise([]), SURPRISES[0]);
  assert.equal(surprise(SURPRISES), null);
});

test("repas décrit : quantités, unités, portions supposées, inconnus", async () => {
  const fs = await import("node:fs");
  const f0 = globalThis.fetch;
  globalThis.fetch = async () => ({ json: async () => JSON.parse(fs.readFileSync(new URL("../data/ciqual.json", import.meta.url), "utf8")) });
  try {
    const { decrire } = await import("../js/describe.js");
    const r = await decrire("200 g de poulet, 1 c. à soupe d'huile d'olive, 250 ml de lait écrémé, deux oeufs et xyzzz");
    const by = (re) => r.items.find((i) => re.test(i.name));
    assert.equal(by(/Poulet/).g, 200);
    assert.equal(by(/Poulet/).guess, false);
    assert.equal(by(/Huile/).g, 15);
    assert.equal(by(/Lait/).g, 250);
    assert.equal(by(/Oeuf/).g, 110);
    assert.equal(by(/Oeuf/).guess, true);
    assert.deepEqual(r.inconnus, ["xyzzz"]);
    for (const i of r.items) assert.ok(i.lo <= i.kcal && i.kcal <= i.hi);
    await assert.rejects(() => decrire("   "));
  } finally {
    globalThis.fetch = f0;
  }
});
