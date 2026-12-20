import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../js/engine.js";
import { EXERCISES, EX, ALL_GEAR, BRANDS, DEFAULT_PROGRAM, MUSCLES, EQUIP, JOINTS } from "../js/catalog.js";
import { adaptProgram, canDo, substitute, canCardio } from "../js/gym.js";
const near = (a, b, t = 0.01) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b}`);
test("catalogue cohérent", () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  for (const e of EXERCISES) {
    assert.ok(
      MUSCLES[e.muscle] &&
        EQUIP[e.eq] &&
        e.also.every((m) => MUSCLES[m]) &&
        e.j.every((j) => JOINTS[j]) &&
        e.gear.every((g) => ALL_GEAR.includes(g)) &&
        e.min <= e.max,
      e.id,
    );
    if (e.eq !== "corps") assert.ok(e.gear.length, e.id);
  }
});
test("masse grasse au mètre, calculée à la main", () => {
  near(E.tapeFat({ sex: "H", cm: 180, neck: 40, waist: 100 }), 495 / (1.0324 - 0.19077 * Math.log10(60) + 0.15456 * Math.log10(180)) - 450);
  near(E.tapeFat({ sex: "H", cm: 178, neck: 38, waist: 85 }), 16.6, 1);
  assert.equal(E.tapeFat({ sex: "H", cm: 180, neck: 90, waist: 80 }), null);
  assert.ok(E.tapeFat({ sex: "F", cm: 165, neck: 34, waist: 80, hip: 100 }) > 25);
});
test("masse maigre : sources combinées", () => {
  const p = { sex: "H", cm: 180, kg: 120 },
    f = E.leanFormula(p);
  near(E.leanMass(p), f);
  near(E.leanMass({ ...p, body: { device: { pct: 40, kg: 120 }, photo: { pct: 10, kg: 120 } } }), 72);
  near(E.leanMass({ ...p, body: { tape: { pct: 40, kg: 120 }, photo: { pct: 30, kg: 120 } } }), (f + 72 + 42) / 2.5);
  near(E.leanFrom({ pct: 40, kg: 120 }, 100), 67); // 20 kg perdus, 5 kg de maigre
});
test("charges disponibles", () => {
  const h = { min: 2, step: 2, max: 40 };
  assert.equal(E.pickLoad(h, 52.5, 1), 52.5);
  assert.equal(E.pickLoad(h, 22, 1), 24);
  assert.equal(E.pickLoad(h, 23, 1), 24);
  assert.equal(E.pickLoad(h, 23, -1), 22);
  assert.equal(E.pickLoad(h, 40, 1), 40);
  assert.equal(E.pickLoad(h, 2, -1), 2);
  assert.equal(E.pickLoad(h, 13.3, 0), 14);
  const l = { list: [7, 14, 20, 27.5] };
  assert.equal(E.pickLoad(l, 14, 1), 20);
  assert.equal(E.pickLoad(l, 27.5, 1), 27.5);
  assert.equal(E.pickLoad(l, 14, -1), 7);
  assert.equal(E.pickLoad(l, 22, 0), 20);
  assert.equal(E.pickLoad({ step: 5 }, 37, 1), 42);
  assert.equal(E.pickLoad({ min: 1.25, step: 1.25 }, 3.75, 1), 5);
  assert.deepEqual(E.loadsPreview(h, 3), [2, 4, 6]);
  assert.deepEqual(E.parseLoads("5, 10, 12,5, 20"), [5, 10, 12.5, 20]);
  assert.deepEqual(E.parseLoads("20 5 ; 7,5"), [5, 7.5, 20]);
  assert.deepEqual(E.parseLoads("5,10,15"), [5, 10, 15]);
  assert.deepEqual(E.parseLoads(""), []);
});
const S = (kg, reps) => ({ kg, reps, rir: 2, type: "N", done: true });
test("progression sur charges réelles", () => {
  assert.deepEqual(E.nextLoad([S(20, 12)], { min: 8, max: 12, loads: { list: [20, 27] } }), { kg: 27, reps: 8, why: "up" });
  assert.deepEqual(E.nextLoad([S(27, 12)], { min: 8, max: 12, loads: { list: [20, 27] } }), { kg: 27, reps: 13, why: "reps" });
  assert.deepEqual(E.nextLoad([S(30, 12)], { min: 6, max: 12, loads: { step: 5 }, assist: true }), { kg: 25, reps: 6, why: "up" });
  assert.deepEqual(E.nextLoad([S(30, 4)], { min: 6, max: 12, loads: { step: 5 }, assist: true }), { kg: 35, reps: 6, why: "down" });
  assert.deepEqual(E.nextLoad([S(0, 15)], { min: 6, max: 15, loads: { step: 1 } }), { kg: 0, reps: 16, why: "reps" });
});
test("programme adapté à chaque salle, sans doublon ni exercice impossible", () => {
  for (const b of BRANDS) {
    const { program } = adaptProgram(DEFAULT_PROGRAM, b.gear);
    program.forEach((d, k) => {
      assert.ok(
        d.items.every((i) => canDo(i.id, b.gear)),
        b.id + d.name,
      );
      assert.equal(new Set(d.items.map((i) => i.id)).size, d.items.length, b.id + d.name);
      assert.ok(d.items.length >= (b.id === "rien" ? 4 : DEFAULT_PROGRAM[k].items.length - 1), `${b.id} ${d.name} ${d.items.length}`);
      assert.ok(canCardio(d.cardio.kind, b.gear));
    });
  }
});
test("retour à la salle complète : programme d'origine", () => {
  for (const b of ["communale", "maison", "rien"]) {
    const g = BRANDS.find((x) => x.id === b).gear,
      back = adaptProgram(adaptProgram(DEFAULT_PROGRAM, g).program, ALL_GEAR).program;
    assert.deepEqual(
      back.map((d) => d.items.map((i) => [i.id, i.sets])),
      DEFAULT_PROGRAM.map((d) => d.items.map((i) => [i.id, i.sets])),
      b,
    );
    assert.deepEqual(
      back.map((d) => d.cardio),
      DEFAULT_PROGRAM.map((d) => d.cardio),
    );
  }
  const same = adaptProgram(DEFAULT_PROGRAM, ALL_GEAR);
  assert.equal(same.changes.length, 0);
  const home = BRANDS.find((x) => x.id === "maison").gear,
    once = adaptProgram(DEFAULT_PROGRAM, home).program;
  assert.equal(adaptProgram(once, home).changes.filter((c) => c.to).length, 0);
});
test("substitution : même mouvement d'abord", () => {
  assert.equal(EX[substitute("presse", ["halteres"])].m, "squat");
  assert.equal(substitute("leg-curl-assis", ALL_GEAR), "leg-curl-allonge");
});
import { existsSync, readdirSync } from "node:fs";
import { PIC, VID, howTo, videoUrl } from "../js/guide.js";
test("guide : chaque exercice a ses consignes, un schéma présent et un lien", () => {
  const used = new Set();
  for (const e of EXERCISES) {
    assert.equal(howTo(e.id).length, 3, e.id);
    assert.ok(PIC[e.id], "schéma " + e.id);
    for (const k of [1, 2]) {
      const f = `img/ex/${PIC[e.id][0]}-${k}.webp`;
      used.add(f);
      assert.ok(existsSync(f), f);
    }
    assert.ok(videoUrl(e.id).startsWith("https://www.youtube.com/"));
  }
  for (const id of [...Object.keys(PIC), ...Object.keys(VID)]) assert.ok(EX[id], id);
  for (const v of Object.values(VID)) assert.match(v, /^[\w-]{11}$/);
  const orphan = readdirSync("img/ex").filter((f) => f.endsWith(".webp") && !used.has("img/ex/" + f));
  assert.deepEqual(orphan, []);
  const no = DEFAULT_PROGRAM.flatMap((d) => d.items.map((i) => i.id)).filter((id) => !VID[id]);
  assert.deepEqual([...new Set(no)].sort(), ["abducteurs", "adducteurs", "pallof"]);
});
