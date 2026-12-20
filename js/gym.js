// Adapte le programme au matériel de la salle. Fonctions pures, testées.
import { EX, EXERCISES, newItem } from "./catalog.js";
export const canDo = (id, gear) => !!EX[id] && EX[id].gear.every((g) => gear.includes(g));
const RANK = { machine: 6, poulie: 5, halteres: 4, banc: 3, elastique: 2, corps: 1 };
// Meilleur équivalent : même mouvement d'abord, puis même muscle ; le matériel le plus stable est préféré
export function substitute(id, gear, used = new Set()) {
  const o = EX[id];
  if (!o) return null;
  let best = null,
    bs = 0;
  for (const x of EXERCISES) {
    if (x.id === id || used.has(x.id) || !canDo(x.id, gear)) continue;
    const m = x.m === o.m,
      q = x.muscle === o.muscle;
    if (!m && !q) continue;
    const s = (m ? 100 : 0) + (q ? 40 : 0) + x.also.filter((a) => o.also.includes(a)).length * 3 + RANK[x.eq];
    if (s > bs) {
      bs = s;
      best = x.id;
    }
  }
  return best;
}
const CARDIO_GEAR = { velo: "c-velo", elliptique: "c-elliptique", marche: null };
export const canCardio = (k, gear) => !CARDIO_GEAR[k] || gear.includes(CARDIO_GEAR[k]);
// orig garde l'exercice prévu au départ : il revient dès que le matériel est de nouveau là
export function adaptProgram(program, gear) {
  const changes = [],
    days = program.map((d) => {
      const all = [...d.items];
      for (const o of [...(d.off || [])].sort((a, b) => a.pos - b.pos)) all.splice(Math.min(o.pos, all.length), 0, o.item);
      const used = new Set(all.map((i) => i.orig || i.id).filter((id) => canDo(id, gear))),
        items = [],
        off = [];
      all.forEach((i, pos) => {
        const want = i.orig || i.id;
        if (canDo(want, gear)) {
          if (want === i.id) items.push(i);
          else {
            items.push({ ...newItem(want), sets: i.sets });
            changes.push({ day: d.name, from: i.id, to: want });
          }
          return;
        }
        if (i.id !== want && canDo(i.id, gear) && !used.has(i.id)) {
          used.add(i.id);
          items.push(i);
          return;
        }
        const s = substitute(want, gear, used);
        if (s) {
          used.add(s);
          items.push({ ...newItem(s), sets: i.sets, orig: want });
        } else off.push({ pos, item: i.orig ? { ...newItem(want), sets: i.sets } : i });
        changes.push({ day: d.name, from: i.id, to: s });
      });
      let cardio = d.cardio;
      if (cardio) {
        const want = cardio.orig || cardio.kind,
          k = canCardio(want, gear) ? want : ["velo", "elliptique", "marche"].find((c) => canCardio(c, gear));
        cardio = { kind: k, min: cardio.min, ...(k !== want ? { orig: want } : {}) };
      }
      const o = { ...d, items, cardio };
      if (off.length) o.off = off;
      else delete o.off;
      return o;
    });
  return { program: days, changes };
}
