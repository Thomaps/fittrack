import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../js/rewards.js";
import { addDays } from "../js/engine.js";
const base = { sessions: [], days: [], weights: [], perWeek: 3, today: "2026-12-20" },
  ses = (d) => ({ date: d, prs: 0, lifted: 5000 });
test("points : régularité seulement", () => {
  assert.equal(R.score(base).points, 0);
  assert.equal(R.score(base).level, 1);
  const s = R.score({
    ...base,
    sessions: ["2026-12-14", "2026-12-16", "2026-12-18"].map(ses),
    days: [{ date: "2026-12-14", log: true, protein: true, water: true }],
    weights: [{ date: "2026-12-14" }],
  });
  assert.equal(s.points, 150 + 15 + 15 + 5 + 5 + 30);
  assert.equal(s.level, 2);
  assert.equal(s.streak, 1);
  assert.equal(R.score({ ...base, sessions: [ses("2026-12-14"), ses("2026-12-14")] }).points, 50); // une par jour
  const all = Array.from({ length: 7 }, (_, i) => ses(addDays("2026-12-14", i)));
  assert.equal(R.score({ ...base, sessions: all }).points, 5 * 50 + 30); // plafond de 5
});
test("semaines d'affilée : la semaine en cours ne casse rien", () => {
  const s = (a) => a.flatMap((k) => [0, 2, 4].map((i) => ses(addDays(k, i))));
  assert.equal(R.score({ ...base, sessions: s(["2026-11-30", "2026-12-07"]) }).streak, 2);
  assert.equal(R.score({ ...base, sessions: s(["2026-11-23", "2026-12-07"]) }).streak, 1);
});
test("cadeaux : un par niveau, dans l'ordre, jamais perdus", () => {
  assert.deepEqual(R.pending(4, [2]), [3, 4]);
  assert.deepEqual(R.pending(1, []), []);
  assert.deepEqual(R.owned([2, 3, 4], "skin"), ["rose", "prune"]);
  for (const l of Object.keys(R.GIFTS)) assert.ok(R.giftName(l));
  for (let n = 2; n < 15; n++) assert.ok(R.levelAt(n) > R.levelAt(n - 1));
});
