import * as E from "./engine.js";
import { S, day, put, list, del, saveKv, backupDue } from "./store.js";
import * as M from "./model.js";
import * as F from "./foods.js";
import * as scan from "./scan.js";
import * as P from "./plus.js";
import { kilo } from "./mascot.js";
import * as Fun from "./fun.js";
import * as Snap from "./snap.js";
import { levelBar } from "./view-goals.js";
import { $, esc, fmt, icon, info, field, rb, ring, bar, sheet, closeSheet, toast, dateFr, cap, uid, signed } from "./ui.js";
export const V = {
  fill: [],
  date: E.dayKey(),
  slot: "r1",
  pick: null,
  pending: null,
  undo: null,
  inline: false,
  perr: "",
  busy: false,
  queue: [],
};
const SLOT = { r1: "Repas 1", r2: "Repas 2", r3: "Repas 3", r4: "Repas 4", r5: "Repas 5", ex: "Extras" },
  at = (d, k) => d.meals[k] || [];
// Repas affichés : ceux prévus dans les réglages, plus ceux déjà remplis ce jour-là
const slots = (d) => ["r1", "r2", "r3", "r4", "r5"].filter((k, i) => i < S.settings.meals || at(d, k).length);
const upd = (fn) => {
  const d = structuredClone(day(V.date));
  if (V.date === M.today() || !d.n) d.n = S.settings.meals;
  d.meals[V.slot] = at(d, V.slot);
  fn(d);
  d.pt = M.goals(V.date).protein;
  d.wt = E.waterTarget(S.settings.water, M.trainMin(V.date));
  return put("days", d);
};
export const SCANNER_URL = "https://claude.ai/artifact/DC5F479jg45JU3Wv8wf4Fx";

const WEEKS = 8;
function strip() {
  const t = M.today(),
    mon = E.weekStart(t),
    from = E.addDays(mon, -7 * (WEEKS - 1)),
    first = V.date < from ? E.weekStart(V.date) : from;
  let h = "";
  for (let k = first; k <= E.addDays(mon, 6); k = E.addDays(k, 7)) {
    h += `<div data-key="${k}">`;
    for (let i = 0; i < 7; i++) {
      const d = E.addDays(k, i),
        x = S.days[d],
        on = d === V.date;
      h += `<button data-a="goDay" data-d="${d}" ${on ? 'aria-current="date"' : ""} ${d > t ? "disabled" : ""} aria-label="${dateFr(E.keyTime(d))}"><small>${"LMMJVSD"[i]}</small><b>${+d.slice(8)}</b><i class="${x && M.isComplete(x) ? "full" : x && M.dayItems(x).length ? "half" : ""}"></i></button>`;
    }
    h += "</div>";
  }
  return `<nav class="week" aria-label="Choisir un jour">${h}</nav>`;
}
export function mounted() {
  const w = $(".week"),
    c = w && $("[aria-current]", w);
  if (!w || !c) return;
  const pg = c.parentElement;
  if (w.on !== V.date) {
    w.on = V.date;
    w.scrollLeft = pg.offsetLeft - w.offsetLeft;
  }
}
const macro = (l, v, g, cls, sub, i = "") =>
  `<div class="mac"><p><span>${l}${i}</span><b class="${cls === "c" && v > g ? "bad" : ""}">${fmt(v)}<small> / ${fmt(g)} g</small></b></p>${bar(v, g, cls)}${sub ? `<em>${sub}</em>` : ""}</div>`;
// Premiers pas : trois actions, la carte disparaît une fois faites
function guide() {
  const st = S.settings;
  if (st.guideOff || V.date !== M.today()) return "";
  const t = [
    [list("days").some((d) => M.dayItems(d).length), "Ajoute ton premier repas", 'data-a="add" data-k="r1"'],
    [M.sessions().length > 0, "Fais ta première séance", 'data-a="tab" data-v="seance"'],
    [M.weights().length > 1, "Pèse-toi demain matin, à jeun", 'data-a="focusKg"'],
  ];
  if (t.every((x) => x[0])) return "";
  return `<section class="card guide" data-key="guide"><div class="sh"><h2>Pour bien démarrer</h2>${rb("guideOff", "close", "Masquer l'aide")}</div>${t.map(([ok, l, a]) => `<button class="row ${ok ? "did" : ""}" ${a} ${ok ? "disabled" : ""}><i>${ok ? icon("check") : ""}</i><span>${l}</span>${ok ? "" : icon("right")}</button>`).join("")}</section>`;
}
// Affichage simple, par défaut : calories, protéines, poids, les repas, l'eau
function simple() {
  const d = day(V.date),
    g = M.goals(V.date),
    t = M.dayTotals(d),
    isT = V.date === M.today(),
    pl = g.protein - t.p,
    wt = E.waterTarget(S.settings.water, M.trainMin(V.date)),
    drinks = M.hasDrink(d),
    st = S.settings,
    h = new Date().getHours();
  const win =
      st.windowOn && isT
        ? h >= st.windowFrom && h < st.windowTo
          ? `Repas possibles jusqu'à ${st.windowTo} h`
          : `Prochain repas à ${st.windowFrom} h`
        : "",
    ex = at(d, "ex").length || st.extras;
  const ses = M.sessions().some((x) => x.date === V.date),
    late = isT && (h >= 22 || h < 6),
    full = t.p >= 0.9 * g.protein,
    mood = late ? "sleep" : ses || full ? "happy" : "open";
  return `${field(isT ? "Aujourd'hui" : cap(dateFr(E.keyTime(V.date), { weekday: "long", day: "numeric", month: "short" })), win, `${strip()}<div class="card hero"><div class="split"><button class="plain" data-a="info" data-k="kcal" aria-label="Voir le calcul de l'objectif">${ring(t.kcal, g.kcal, "Énergie")}</button><button class="plain prot" data-a="info" data-k="protein">${st.game ? kilo(mood, ses ? "lift" : "wave", S.rewards.item) : ""}<span>Protéines</span><b>${fmt(Math.abs(pl))}<small> g</small></b><em>${pl > 0 ? "à manger encore" : "au-dessus de l'objectif"}</em>${bar(t.p, g.protein, "p")}</button></div>${rest(d, g, t)}<p class="foot"><span>Glucides <b class="${t.c > g.carbs ? "bad" : ""}">${fmt(t.c)}</b> / ${fmt(g.carbs)} g</span><span>Lipides <b>${fmt(t.f)}</b> / ${fmt(g.fat)} g</span></p></div>`, "day")}
  ${backupDue() && isT ? `<section class="card line" data-key="bk"><div><b>Sauvegarde de la semaine</b><small>${S.access ? `Au nom de ${esc(S.access.prenom)}, ` : ""}dans Fichiers ou iCloud</small></div><button class="pill" data-a="export">Enregistrer</button></section>` : ""}${st.game && isT ? questCard(d, g, t) : ""}${lundi()}${st.game ? levelBar() : ""}${guide()}${slots(
    d,
  )
    .map((k) => slot(k, d))
    .join("")}${ex ? slot("ex", d) : `<button class="more" data-a="add" data-k="ex">${icon("plus")}Ajouter un extra</button>`}
  ${isT && canFill() ? `<button class="btn wide soft adds" data-a="fill">${icon("plus")}Compléter mes protéines</button>` : ""}
  ${weigh()}
  <section class="card line" data-key="eau"><div><b>💧 Eau</b><small>${fmt(d.water / 1000, 2)} sur ${fmt(wt / 1000, 2)} L</small></div><div class="wat">${rb("water", "minus", "Retirer 25 cl", `data-n="-250" ${d.water ? "" : "disabled"}`)}<button class="pill" data-a="water" data-n="250">${icon("plus")}25 cl</button></div></section>
  ${drinks.length ? `<p class="hint bad">${fmt(E.sumItems(drinks).kcal)} kcal liquides : ${esc(drinks.map((x) => x.name).join(", "))}.</p>` : ""}`;
}
function weigh() {
  const w = S.weights[V.date],
    a7 = E.avg7(M.weights(), V.date),
    lastW = M.weights()
      .filter((x) => x.date < V.date)
      .pop();
  return `<form class="card line weigh ${w ? "done" : ""}" data-f="weigh" data-key="w${V.date}"><label for="kg"><b>Poids</b><small>${a7 ? `Moyenne 7 jours ${fmt(a7.kg, 1)} kg` : "À jeun, le matin"}</small></label><div class="unit"><input id="kg" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="${lastW ? fmt(lastW.kg, 1) : "–"}" value="${w ? String(w.kg).replace(".", ",") : ""}"><span>kg</span></div><button class="rb main" aria-label="Enregistrer la pesée">${icon("check")}</button></form>`;
}
export function render() {
  if (!S.settings.full) return simple();
  const d = day(V.date),
    g = M.goals(V.date),
    t = M.dayTotals(d),
    isT = V.date === M.today(),
    tr = M.isTraining(V.date),
    wt = E.waterTarget(S.settings.water, M.trainMin(V.date)),
    drinks = M.hasDrink(d),
    st = S.settings,
    late = d.coffees.some((c) => new Date(c).getHours() >= st.coffeeHour);
  const pl = g.protein - t.p,
    h = new Date().getHours(),
    win =
      st.windowOn && isT
        ? h >= st.windowFrom && h < st.windowTo
          ? `Repas possibles jusqu'à ${st.windowTo} h`
          : `Prochain repas à ${st.windowFrom} h`
        : "";
  return `${field(isT ? "Aujourd'hui" : cap(dateFr(E.keyTime(V.date), { weekday: "long", day: "numeric", month: "short" })), win, strip())}
  <section class="card hero"><div class="split">${ring(t.kcal, g.kcal, "Énergie")}<div class="macs">${macro("Protéines", t.p, g.protein, "p", pl > 0 ? `${fmt(pl)} g restants` : "Objectif atteint", info("protein"))}${macro("Glucides", t.c, g.carbs, "c")}${macro("Lipides", t.f, g.fat, "f")}</div></div>
    ${rest(d, g, t)}<div class="foot"><button class="pill" data-a="dayType" aria-pressed="${tr}">${tr ? "Entraînement" : "Repos"}${icon("swap")}</button><span>${fmt(t.kcal)} / ${fmt(g.kcal)} kcal ${info("kcal")}</span></div></section>
  ${lundi()}${weigh()}
  ${[...slots(d), "ex"].map((k) => slot(k, d)).join("")}
  <div class="tiles"><section class="card tile"><p>${icon("drop")}Eau ${info("water")}</p><b>${fmt(d.water / 1000, 2)}<small> / ${fmt(wt / 1000, 2)} L</small></b>${bar(d.water, wt, "p")}<div>${rb("water", "minus", "Retirer 25 cl", `data-n="-250" ${d.water ? "" : "disabled"}`)}<button class="pill" data-a="water" data-n="250">25 cl</button><button class="pill" data-a="water" data-n="500">50 cl</button></div></section>
  <section class="card tile"><p>${icon("cup")}Café</p><b class="${d.coffees.length > st.coffeeMax ? "bad" : ""}">${d.coffees.length}<small> / ${st.coffeeMax} max</small></b>${bar(d.coffees.length, st.coffeeMax, "f")}<div>${rb("coffee", "minus", "Retirer un café", `data-n="-1" ${d.coffees.length ? "" : "disabled"}`)}<button class="pill" data-a="coffee" data-n="1">1 café</button></div></section></div>
  <p class="hint ${drinks.length ? "bad" : ""}">${drinks.length ? `${fmt(E.sumItems(drinks).kcal)} kcal liquides : ${esc(drinks.map((x) => x.name).join(", "))}` : "Aucune calorie liquide"}${late ? `. Café pris après ${st.coffeeHour} h, il peut retarder l'endormissement` : ""}.</p>`;
}
function slot(k, d) {
  const it = at(d, k),
    first = slots(d).find((q) => !at(d, q).length) === k,
    ex = k === "ex" && !it.length && !S.settings.extras,
    t = E.sumItems(it),
    favs = list("favs")
      .sort((a, b) => (b.used || 0) - (a.used || 0))
      .slice(0, 6),
    y = at(day(E.addDays(V.date, -1)), k);
  return `<section class="card meal" data-key="${k}"><div class="sh"><div><h2><span class="se">${Fun.SLOT_EMO[k]}</span>${SLOT[k]}</h2><p>${it.length ? `${fmt(t.kcal)} kcal, ${fmt(t.p)} g de protéines` : ex ? "Facultatif" : S.settings.full ? "Rien pour l'instant" : first ? "Cherche, scanne ou photographie" : "Rien pour l'instant"}</p></div>${it.length ? rb("slotMenu", "more", `Options, ${SLOT[k]}`, `data-k="${k}"`) : ""}${it.length || S.settings.full || !first ? rb("add", "plus", `Ajouter un aliment, ${SLOT[k]}`, `data-k="${k}"`, "tint") : ""}</div>
   ${it.map((i, n) => `<button class="row" data-a="editItem" data-k="${k}" data-n="${n}"><i class="fe">${Fun.emo(i.name)}</i><span><b>${esc(i.name)}</b><small>${i.g ? fmt(i.g) + " g, " : ""}${fmt(i.p, 1)} g prot.${i.est ? ` Estimé : ${fmt(i.lo)} à ${fmt(i.hi)} kcal` : ""}</small></span><span class="val">${fmt(i.kcal)}<small> kcal</small></span></button>`).join("")}
   ${!it.length && !ex && (favs.length || y.length) ? `<div class="chips">${y.length ? `<button class="pill" data-a="yesterday" data-k="${k}">Comme hier</button>` : ""}${favs.map((f) => `<button class="pill" data-a="useFav" data-k="${k}" data-id="${esc(f.id)}">${Fun.emo(f.name)} ${esc(f.name)}</button>`).join("")}</div>` : ""}${!it.length && !S.settings.full && first ? `<div class="two"><button class="btn soft" data-a="add" data-k="${k}">${icon("plus")}Ajouter</button>${S.settings.photoAI ? shotBtn(k, "soft", "📸 Photo") : ""}</div>` : ""}</section>`;
}
// Compléter les protéines : aliments déjà mangés, puis classiques riches en protéines de la base Ciqual
const CLASSIQUES = [
  "skyr nature",
  "fromage blanc 0%",
  "poulet filet cuit",
  "dinde escalope cuite",
  "thon au naturel",
  "cabillaud cuit",
  "oeuf dur",
  "jambon blanc",
  "crevette cuite",
  "tofu nature",
];
const left = () => {
  const d = day(V.date),
    g = M.goals(V.date),
    t = M.dayTotals(d);
  return { p: g.protein - t.p, kcal: g.kcal - t.kcal, c: g.carbs - t.c };
};
export const canFill = () => {
  const l = left();
  return l.p >= 10 && l.kcal >= 80;
};
async function fillSheet() {
  await F.loadBase().catch(() => {});
  const l = left(),
    seen = new Set(),
    mine = recents().map(per100),
    base = CLASSIQUES.map((q) => F.search(q).find((f) => f.p >= 8));
  const s = P.fill(
    [...mine, ...base].filter((f) => f && !seen.has(f.name) && seen.add(f.name)),
    l,
  ).slice(0, 8);
  V.fill = s;
  const k = slots(day(V.date)).find((q) => !at(day(V.date), q).length) || slots(day(V.date)).pop();
  V.slot = k;
  sheet(
    "Compléter mes protéines",
    `<p class="hint">Il reste ${fmt(l.p)} g de protéines et ${fmt(Math.max(0, l.kcal))} kcal. Chaque portion tient dans ce reste, glucides compris. Ajout au ${SLOT[k].toLowerCase()}.</p>${s.length ? s.map((x, n) => `<button class="row" data-a="fillAdd" data-n="${n}"><span><b>${esc(x.f.name)}</b><small>${fmt(x.g)} g : ${fmt(x.p)} g de protéines, ${fmt(x.kcal)} kcal</small></span>${icon("plus")}</button>`).join("") : `<p class="hint">Aucun aliment ne tient dans le reste du jour. Les calories sont presque toutes utilisées.</p>`}`,
  );
}
export const nextSlot = () => {
  const d = day(M.today());
  return slots(d).find((k) => !at(d, k).length) || "ex";
};
// Ce qu'il reste pour les repas encore vides
function rest(d, g, t) {
  const e = slots(d).filter((k) => !at(d, k).length),
    k = g.kcal - t.kcal,
    p = Math.max(0, g.protein - t.p);
  if (!e.length || k < 50) return k < 0 ? `<p class="nm">${fmt(-k)} kcal au-dessus de l'objectif du jour.</p>` : "";
  return `<p class="nm">${e.length === 1 ? `Pour le ${SLOT[e[0]].toLowerCase()} : <b>${fmt(k)} kcal</b>, dont ${fmt(p)} g de protéines.` : `Pour chacun des ${e.length} repas restants : environ <b>${fmt(Math.round(k / e.length / 10) * 10)} kcal</b>, dont ${fmt(Math.round(p / e.length))} g de protéines.`}</p>`;
}
// Bilan du lundi : la semaine passée en une carte, jusqu'à ce qu'on la ferme
function lundi() {
  const cur = E.weekStart(M.today()),
    st = S.settings;
  if (st.bilanSeen === cur || V.date !== M.today()) return "";
  const w = M.week(E.addDays(cur, -7));
  if (!w.count && !w.days) return "";
  const x = [
    `${w.count} séance${w.count > 1 ? "s" : ""} sur ${st.perWeek}`,
    w.avg ? `poids moyen ${fmt(w.avg.kg, 1)} kg${w.delta !== null ? ` (${signed(w.delta)})` : ""}` : "",
    w.protein !== null ? `${fmt(w.protein)} g de protéines par jour` : "",
    w.waistDelta !== null ? `tour de taille ${signed(w.waistDelta)} cm` : "",
  ].filter(Boolean);
  return `<section class="card" data-key="lundi"><div class="sh"><div><h2>Ta semaine passée</h2><p>Du ${dateFr(E.keyTime(w.start), { day: "numeric", month: "short" })} au ${dateFr(E.keyTime(w.end), { day: "numeric", month: "short" })}</p></div>${rb("lundiOff", "close", "Fermer le bilan")}</div><p>${cap(x.join(", "))}.</p><button class="btn wide" data-a="seeWeek" data-w="${w.start}">Voir le détail</button></section>`;
}
const recents = () => {
  const seen = new Map();
  for (const d of list("days")
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 45))
    for (const i of M.dayItems(d)) if (i.g && !i.est && !seen.has(i.name)) seen.set(i.name, i);
  return [...seen.values()].slice(0, 15);
};
const dens = (p, k) => {
  const v = E.proteinDensity(p, k);
  return v === null ? "" : fmt(v, 1);
};
const hit = (f, n) =>
  `<button class="row" data-a="pick" data-n="${n}"><i class="fe">${Fun.emo(f.name)}</i><span><b>${esc(f.name)}</b><small>${f.brand ? esc(f.brand) + ", " : ""}${fmt(f.kcal)} kcal et ${fmt(f.p, 1)} g prot. pour 100 g</small></span><span class="val">${S.settings.full ? `${dens(f.p, f.kcal)}<small> g/100 kcal</small>` : icon("plus")}</span></button>`;
let hits = [];
export function results(q) {
  const el = $("#hits");
  if (!el) return;
  if (q.trim().length >= 2) {
    hits = F.search(q);
    el.innerHTML = hits.length
      ? (S.settings.full ? `<p class="hint">À droite : grammes de protéines pour 100 kcal.</p>` : "") + hits.map(hit).join("")
      : `<p class="hint">Aucun aliment trouvé. Essaie un mot plus court ou la saisie libre.</p>`;
    return;
  }
  const r = recents();
  hits = r;
  el.innerHTML = r.length
    ? `<h3>Récents</h3>` +
      r
        .map(
          (i, n) =>
            `<div class="rec"><button class="row" data-a="pickRecent" data-n="${n}"><i class="fe">${Fun.emo(i.name)}</i><span><b>${esc(i.name)}</b><small>${fmt(i.g)} g, ${fmt(i.kcal)} kcal, ${fmt(i.p, 1)} g prot.</small></span></button><button class="rb tint" data-a="again" data-n="${n}" aria-label="Ajouter ${esc(i.name)}, même quantité">${icon("plus")}</button></div>`,
        )
        .join("")
    : `<p class="hint">Écris le nom d'un aliment. La prochaine fois, tes aliments habituels seront ici, à ajouter en un toucher.</p>`;
}
const addTo = async (items) => {
  const isT = V.date === M.today(),
    g = M.goals(V.date),
    before = M.dayTotals(day(V.date)).p,
    st0 = isT && Fun.streak();
  await upd((d) => d.meals[V.slot].push(...items));
  cheer(isT, g, before, st0);
};
// Fêtes : objectif de protéines franchi, série prolongée, quêtes toutes faites
function cheer(isT, g, before, st0) {
  if (!isT) return;
  const d = day(V.date),
    t = M.dayTotals(d),
    q = Fun.quests(d, g, t);
  if (q.every((x) => x.ok)) Fun.party("Journée parfaite : toutes les quêtes sont faites", "🏆");
  else if (before < 0.9 * g.protein && t.p >= 0.9 * g.protein) Fun.party("Objectif de protéines atteint", "🥩");
  else if (st0 && !st0.today) Fun.party(`Série de ${Fun.streak().n} jour${Fun.streak().n > 1 ? "s" : ""}`, "🔥");
}
function questCard(d, g, t) {
  const q = Fun.quests(d, g, t),
    st = Fun.streak(),
    n = q.filter((x) => x.ok).length,
    all = n === q.length;
  return `<section class="card quests ${all ? "all" : ""}" data-key="q"><div class="sh"><div><h2>Quêtes du jour</h2><p>${all ? "Tout est fait ✨" : `${n} sur ${q.length}`}</p></div><span class="flame ${st.today ? "lit" : ""}" aria-label="Série de ${st.n} jours">🔥<b>${st.n}</b></span></div><p class="say">${Fun.say(d, g, t, st)}</p>${q
    .map(
      (x) =>
        `<button class="q ${x.ok ? "ok" : ""} ${x.bad ? "bad" : ""}" ${x.ok || !x.a ? "disabled" : x.a}><i>${x.ok ? "✅" : x.e}</i><span><b>${x.label}</b>${bar(x.ok ? 1 : x.v, x.ok ? 1 : x.goal, "p")}</span><small>${x.ok ? (x.xp ? `+${x.xp} XP` : "Fait") : x.unit ? `${fmt(x.v, x.unit === "L" ? 1 : 0)}/${fmt(x.goal, x.unit === "L" ? 1 : 0)} ${x.unit}` : x.goal > 1 ? `${x.v}/${x.goal}` : x.bad ? "Raté" : x.xp ? `+${x.xp} XP` : ""}</small></button>`,
    )
    .join("")}</section>`;
}
const per100 = (i) => ({
  name: i.name,
  brand: i.brand,
  kcal: i.k100 ?? (i.kcal / i.g) * 100,
  p: i.p100 ?? (i.p / i.g) * 100,
  c: i.c100 ?? (i.c / i.g) * 100,
  f: i.f100 ?? (i.f / i.g) * 100,
  liquid: i.liquid,
  last: i.g,
});
const make = (f, g) => ({
  name: f.name,
  ...(f.brand ? { brand: f.brand } : {}),
  g,
  ...E.portion(f, g),
  liquid: !!f.liquid,
  k100: f.kcal,
  p100: f.p,
  c100: f.c,
  f100: f.f,
});
function qty(f, o = {}) {
  V.pick = { f, ...o };
  const g = o.g || f.last || f.serving || 100;
  sheet(
    f.name,
    `${f.doubt ? `<p class="hint bad">Les calories et les macros de cette fiche ne concordent pas. Vérifie l'étiquette.</p>` : ""}<form data-f="qty"><label for="g">Quantité</label><div class="unit xl"><input id="g" data-i="qty" inputmode="decimal" autocomplete="off" value="${String(g).replace(".", ",")}"><span>${f.liquid ? "ml" : "g"}</span></div><div class="chips">${[...new Set([f.serving, 50, 100, 150, 200, 300].filter(Boolean))].map((v) => `<button type="button" class="pill" data-a="setG" data-n="${v}">${fmt(v)}</button>`).join("")}</div><div id="qv"></div><button class="btn main wide">${o.edit ? "Enregistrer" : "Ajouter au " + SLOT[V.slot].toLowerCase()}</button>${o.edit ? `<button type="button" class="btn wide danger" data-a="delItem">Supprimer</button>` : ""}</form>`,
  );
  qtyView();
}
export function qtyView() {
  const g = E.parseNum($("#g").value) || 0,
    f = V.pick.f,
    p = E.portion(f, g);
  $("#qv").innerHTML =
    `<dl class="stats"><div><dt>Énergie</dt><dd>${fmt(p.kcal)} kcal</dd></div><div><dt>Protéines</dt><dd>${fmt(p.p, 1)} g</dd></div><div><dt>Glucides</dt><dd>${fmt(p.c, 1)} g</dd></div><div><dt>Lipides</dt><dd>${fmt(p.f, 1)} g</dd></div></dl><p class="hint ${f.liquid && f.kcal > 2 ? "bad" : ""}">${f.liquid && f.kcal > 2 ? "Boisson calorique : elle sera comptée dans les calories liquides." : !S.settings.full ? "" : `Densité : ${dens(f.p, f.kcal)} g de protéines pour 100 kcal`}</p>`;
}
function manual(pre = {}) {
  sheet(
    "Saisie libre",
    `<form data-f="manual"><label for="mn">Nom</label><input id="mn" autocomplete="off" value="${esc(pre.name || "")}" placeholder="Omelette jambon"><p class="hint">Valeurs pour la portion entière.</p><div class="grid2">${[
      ["mk", "Énergie (kcal)"],
      ["mp", "Protéines (g)"],
      ["mc", "Glucides (g)"],
      ["mf", "Lipides (g)"],
    ]
      .map(([i, l]) => `<div><label for="${i}">${l}</label><input id="${i}" inputmode="decimal" autocomplete="off"></div>`)
      .join(
        "",
      )}</div><label class="tick"><input type="checkbox" id="ml"> C'est une boisson</label><p class="err" id="merr"></p><button class="btn main wide">Ajouter au ${SLOT[V.slot].toLowerCase()}</button></form>`,
  );
}
const gotProduct = async (code) => {
  try {
    const f = await F.byBarcode(code);
    await F.remember(f);
    qty(f);
  } catch (e) {
    sheet(
      "Code " + code,
      `<p>${esc(e.message)}</p><button class="btn main wide" data-a="manual">Saisie libre</button><button class="btn wide" data-a="scan">Scanner un autre produit</button>`,
    );
  }
};
export function reviewBody() {
  const p = V.pending,
    t = E.sumItems(p.items),
    lo = p.items.reduce((a, i) => a + i.lo, 0),
    hi = p.items.reduce((a, i) => a + i.hi, 0);
  return `<div class="revbox"><p class="hint">${p.inconnus ? "Calcul de l'app sur la table Ciqual. Les quantités marquées « portion supposée » sont à vérifier." : "Estimation à partir d'une photo. Corrige les quantités qui te semblent fausses."}</p><p class="num">${fmt(t.kcal)}<small> kcal, entre ${fmt(lo)} et ${fmt(hi)}</small></p><p class="hint">Protéines ${fmt(t.p)} g, glucides ${fmt(t.c)} g, lipides ${fmt(t.f)} g</p><form data-f="review">${p.items.map((i, n) => `<div class="rev"><i class="fe">${Fun.emo(i.name)}</i><label for="rv${n}"><b>${esc(i.name)}</b><small>${fmt(i.kcal)} kcal${i.guess ? " · portion supposée" : ""}</small></label><div class="unit"><input id="rv${n}" data-i="rev" data-n="${n}" inputmode="decimal" value="${fmt(i.g).replace(/\s/g, "")}"><span>g</span></div><button type="button" class="rb" data-a="revDel" data-n="${n}" aria-label="Retirer ${esc(i.name)}">${icon("close")}</button></div>`).join("")}${p.inconnus && p.inconnus.length ? `<p class="hint bad">Pas reconnu : ${esc(p.inconnus.join(", "))}. Ajoute-le avec la recherche.</p>` : ""}<button class="btn main wide">Valider et ajouter au ${SLOT[V.slot].toLowerCase()}</button></form></div>`;
}
function review() {
  V.perr = "";
  if (V.inline) {
    closeSheet();
    document.dispatchEvent(new Event("ft-render"));
    return;
  }
  sheet(V.pending.name, reviewBody());
}
const paste = (t) => {
  try {
    V.pending = F.parseAnalysis(t);
    review();
  } catch (e) {
    if (V.inline) {
      V.perr = e.message;
      document.dispatchEvent(new Event("ft-render"));
    } else photo(e.message);
  }
};
// Raccourci iPhone : photo prise et analysée par Apple Intelligence, le résultat revient par le presse-papiers
// Repas envoyés depuis Claude (connecteur FitTrack) : relus un par un dans la feuille habituelle
function nextMail() {
  const m = V.queue.shift();
  if (!m) return;
  try {
    V.pending = F.parseAnalysis(JSON.stringify(m));
    V.pending.name = "📩 " + V.pending.name + " (Claude)";
    V.inline = false;
    V.date = M.today();
    V.slot = m.repas || nextSlot();
    review();
  } catch {
    nextMail();
  }
}
let lastMail = 0;
export async function checkMail(force) {
  if (
    !S.settings ||
    !S.profile ||
    !S.settings.photoAI ||
    S.settings.photoVia !== "serveur" ||
    !Snap.pret() ||
    (!force && Date.now() - lastMail < 15000)
  )
    return;
  lastMail = Date.now();
  try {
    const r = await Snap.boite();
    if (!r.length) return;
    V.queue.push(...r);
    if (!V.pending) nextMail();
  } catch {
    /* hors ligne : on réessaiera au prochain retour dans l'app */
  }
}
// Bouton photo : avec le serveur FitTrack, l'appareil photo s'ouvre dans l'app ; sinon la feuille d'explication
export const shotBtn = (k, cls, label, inline = false) =>
  S.settings.photoVia === "serveur"
    ? `<label class="btn ${cls} shot">${label}<input class="vh" type="file" accept="image/*" capture="environment" data-i="snapFile" data-k="${k}" ${inline ? 'data-inline="1"' : ""} aria-label="Prendre en photo le repas"></label>`
    : `<button class="btn ${cls}" data-a="photo" data-k="${k}">${label}</button>`;
export const SHORTCUT = "FitTrack Repas";
export const PROMPT_REPAS = `Tu es nutritionniste. Analyse la photo de ce repas. Identifie chaque aliment visible et estime son poids en grammes tel qu'il est servi (cuit si cuit). Donne les valeurs nutritionnelles d'après les tables françaises Ciqual. Ajoute une fourchette basse et haute de calories pour chaque aliment, selon ton incertitude sur la portion et l'huile de cuisson. Réponds uniquement avec ce JSON, sans texte autour :
{"nom":"nom court du repas","aliments":[{"nom":"Riz basmati cuit","grammes":180,"kcal":234,"kcal_min":200,"kcal_max":270,"p":5,"g":51,"l":1,"liquide":false}]}
p, g et l sont les grammes de protéines, glucides et lipides. liquide vaut true seulement pour une boisson.`;
export const shortcutUrl = () => "shortcuts://run-shortcut?name=" + encodeURIComponent(SHORTCUT);
const photo = (err = "") =>
  sheet(
    "Photo du repas",
    `<ol class="steps">${S.settings.photoVia === "raccourci" ? `<li>Prends la photo : le raccourci l'analyse avec Apple Intelligence.<a class="btn wide" href="${shortcutUrl()}">📸 Prendre la photo</a></li><li>Reviens ici une fois le raccourci terminé.` : `<li>Ouvre la page Scan repas dans Claude et prends ta photo. L'analyse utilise ton abonnement.<a class="btn wide" href="${SCANNER_URL}" target="_blank" rel="noopener">Ouvrir Scan repas</a></li><li>Touche Copier pour FitTrack, puis reviens ici.`}<button class="btn main wide" data-a="pasteAi">Coller le résultat</button></li></ol>${err ? `<p class="hint bad">${esc(err)}</p>` : ""}<details><summary>Le bouton Coller ne marche pas</summary><textarea id="ptxt" rows="4" aria-label="Résultat à coller" placeholder="Colle le résultat ici"></textarea><button class="btn wide" data-a="pasteTxt">Lire ce texte</button></details>`,
  );

export const actions = {
  lundiOff: async () => {
    S.settings.bilanSeen = E.weekStart(M.today());
    await saveKv("settings");
  },
  fill: () => {
    fillSheet();
    return false;
  },
  fillAdd: async (x) => {
    const v = V.fill[+x.n];
    await addTo([make(v.f, v.g)]);
    closeSheet();
    toast("Ajouté : " + v.f.name);
  },
  guideOff: async () => {
    S.settings.guideOff = true;
    await saveKv("settings");
  },
  focusKg: () => {
    $("#kg").focus();
    $("#kg").scrollIntoView({ block: "center", behavior: "smooth" });
    return false;
  },
  goDay: (x) => {
    V.date = x.d;
  },
  dayType: () =>
    upd((d) => {
      d.training = !M.isTraining(V.date);
    }),
  water: async (x) => {
    const isT = V.date === M.today(),
      g = M.goals(V.date),
      wt = E.waterTarget(S.settings.water, M.trainMin(V.date)),
      w0 = day(V.date).water;
    await upd((d) => {
      d.water = Math.max(0, d.water + +x.n);
    });
    const d = day(V.date);
    if (!isT || w0 >= wt || d.water < wt) return;
    if (Fun.quests(d, g, M.dayTotals(d)).every((q) => q.ok)) Fun.party("Journée parfaite : toutes les quêtes sont faites", "🏆");
    else Fun.party("Eau du jour bue", "💧");
  },
  coffee: (x) =>
    upd((d) => {
      if (+x.n > 0) d.coffees.push(V.date === M.today() ? Date.now() : E.keyTime(V.date));
      else d.coffees.pop();
    }),
  add: (x) => {
    V.slot = x.k;
    if (x.today) V.date = M.today();
    sheet(
      SLOT[x.k],
      `<div class="search"><input id="q" data-i="search" type="search" placeholder="Poulet, œuf, courgette" aria-label="Chercher un aliment" autocomplete="off" autocorrect="off"></div><div class="three"><button class="btn" data-a="scan">${icon("scan")}Code-barres</button>${S.settings.photoAI ? shotBtn(x.k, "", `${icon("photo")}Photo`) : ""}<button class="btn" data-a="manual">${icon("pen")}Saisie libre</button></div><div id="hits"></div>`,
      { tall: true },
    );
    results("");
    F.loadBase()
      .then(() => {
        const q = $("#q");
        if (q && q.value) results(q.value);
      })
      .catch(() => toast("Base d'aliments non chargée. Vérifie le réseau au premier lancement."));
    return false;
  },
  pick: (x) => {
    qty(hits[+x.n]);
    return false;
  },
  pickRecent: (x) => {
    qty(per100(hits[+x.n]));
    return false;
  },
  setG: (x) => {
    $("#g").value = x.n;
    qtyView();
    return false;
  },
  again: async (x) => {
    await addTo([{ ...hits[+x.n] }]);
    closeSheet();
    toast("Ajouté : " + hits[+x.n].name);
  },
  manual: () => {
    scan.stop();
    manual();
    return false;
  },
  photo: (x) => {
    if (x.k) V.slot = x.k;
    if (x.today) V.date = M.today();
    photo();
    return false;
  },
  scan: () => {
    sheet(
      "Code-barres",
      `<div class="cam"><video id="cam" playsinline muted></video><i></i></div><p class="hint" id="camMsg">Place le code-barres dans le cadre.</p><form data-f="code"><label for="code">Ou tape le code</label><div class="inline"><input id="code" inputmode="numeric" autocomplete="off"><button class="btn">Chercher</button></div></form>`,
      { onClose: scan.stop },
    );
    scan.start(
      (c) => {
        sheet("Code " + c, `<p class="hint">Recherche du produit…</p>`);
        gotProduct(c);
      },
      (m) => {
        const e = $("#camMsg");
        if (e) {
          e.textContent = m;
          e.classList.add("bad");
          $(".cam").remove();
        }
      },
    );
    return false;
  },
  pasteAi: async (x) => {
    V.inline = !!x.inline;
    if (V.inline) {
      V.date = M.today();
      if (x.k) V.slot = x.k;
    }
    let t = "";
    try {
      t = await navigator.clipboard.readText();
    } catch {
      if (V.inline) {
        V.perr = "Collage refusé par le navigateur. Colle le résultat dans le champ ci-dessous.";
        return;
      }
      photo("Collage refusé par le navigateur. Utilise le champ ci-dessous.");
      return false;
    }
    paste(t);
    return false;
  },
  pasteTxt: (x) => {
    V.inline = !!x.inline;
    if (V.inline) V.date = M.today();
    paste($("#ptxt").value);
    return false;
  },
  revDel: (x) => {
    V.pending.items.splice(+x.n, 1);
    if (V.pending.items.length) {
      review();
      return false;
    }
    V.pending = null;
    if (!V.inline) closeSheet();
  },
  editItem: (x) => {
    V.slot = x.k;
    const i = day(V.date).meals[x.k][+x.n];
    if (i.g) qty(per100(i), { edit: +x.n, g: i.g, item: i });
    else {
      V.pick = { edit: +x.n };
      sheet(
        i.name,
        `<p>${fmt(i.kcal)} kcal, ${fmt(i.p, 1)} g de protéines, ${fmt(i.c, 1)} g de glucides, ${fmt(i.f, 1)} g de lipides.</p><button class="btn wide danger" data-a="delItem">Supprimer</button>`,
      );
    }
    return false;
  },
  delItem: async () => {
    await upd((d) => d.meals[V.slot].splice(V.pick.edit, 1));
    closeSheet();
  },
  slotMenu: (x) => {
    V.slot = x.k;
    sheet(
      SLOT[x.k],
      `<form data-f="fav"><label for="fn">Enregistrer comme repas type</label><div class="inline"><input id="fn" autocomplete="off" placeholder="Nom du repas"><button class="btn main">Enregistrer</button></div></form><button class="btn wide" data-a="clearSlot">Vider ce repas</button>${
        list("favs").length
          ? `<h3>Repas types</h3>${list("favs")
              .map(
                (f) =>
                  `<div class="rec"><button class="row" data-a="useFav" data-k="${x.k}" data-id="${esc(f.id)}"><span><b>${esc(f.name)}</b><small>${fmt(E.sumItems(f.items).kcal)} kcal, ${fmt(E.sumItems(f.items).p)} g prot. Toucher pour ajouter.</small></span></button><button class="rb" data-a="delFav" data-id="${esc(f.id)}" aria-label="Supprimer ${esc(f.name)}">${icon("trash")}</button></div>`,
              )
              .join("")}`
          : ""
      }`,
    );
    return false;
  },
  clearSlot: async () => {
    await upd((d) => {
      d.meals[V.slot] = [];
    });
    closeSheet();
  },
  delFav: async (x) => {
    await del("favs", x.id);
    closeSheet();
    toast("Repas type supprimé");
  },
  useFav: async (x) => {
    if (x.today) V.date = M.today();
    V.slot = x.k;
    const f = S.favs[x.id];
    await addTo(structuredClone(f.items));
    await put("favs", { ...f, used: (f.used || 0) + 1 });
    closeSheet();
    toast("Ajouté : " + f.name);
  },
  yesterday: async (x) => {
    V.slot = x.k;
    await addTo(structuredClone(at(day(E.addDays(V.date, -1)), x.k)));
  },
};
export const forms = {
  weigh: async () => {
    const v = E.parseNum($("#kg").value);
    if (!v || v < 30 || v > 350) {
      toast("Indique un poids entre 30 et 350 kg");
      return false;
    }
    const p = M.weights()
      .filter((x) => x.date < V.date)
      .pop();
    await put("weights", { date: V.date, kg: E.round(v, 1) });
    document.activeElement.blur();
    toast(
      p && Math.abs(p.kg - v) > 6 && E.daysBetween(p.date, V.date) < 10
        ? `Écart de ${signed(v - p.kg)} kg avec la dernière pesée : vérifie la saisie`
        : "Pesée enregistrée",
    );
  },
  qty: async () => {
    const g = E.parseNum($("#g").value);
    if (!g || g <= 0 || g > 5000) {
      toast("Indique une quantité entre 1 et 5 000 g");
      return false;
    }
    const { f, edit, item } = V.pick;
    let n = make(f, g);
    if (item && item.est) {
      const k = g / item.g;
      n = { ...n, est: true, lo: E.round(item.lo * k), hi: E.round(item.hi * k) };
    }
    if (edit !== undefined)
      await upd((d) => {
        d.meals[V.slot][edit] = n;
      });
    else await addTo([n]);
    closeSheet();
    if (edit === undefined) toast("Ajouté : " + f.name);
  },
  manual: async () => {
    const v = (i) => E.parseNum($("#" + i).value),
      k = v("mk"),
      p = v("mp") || 0,
      c = v("mc") || 0,
      f = v("mf") || 0;
    if (k === null || k < 0 || k > 6000 || Math.min(p, c, f) < 0) {
      $("#merr").textContent = "Indique au moins l'énergie, entre 0 et 6 000 kcal.";
      return false;
    }
    await addTo([{ name: $("#mn").value.trim() || "Saisie libre", kcal: E.round(k), p, c, f, liquid: $("#ml").checked }]);
    closeSheet();
  },
  code: () => {
    const c = $("#code").value.replace(/\D/g, "");
    if (!scan.validEan(c)) {
      toast("Code incorrect : vérifie les chiffres sous le code-barres");
      return false;
    }
    scan.stop();
    sheet("Code " + c, `<p class="hint">Recherche du produit…</p>`);
    gotProduct(c);
    return false;
  },
  fav: async () => {
    const n = $("#fn").value.trim();
    if (!n) {
      toast("Donne un nom au repas");
      return false;
    }
    await put("favs", { id: uid(), name: n.slice(0, 40), items: structuredClone(day(V.date).meals[V.slot]), used: 0 });
    closeSheet();
    toast("Repas type enregistré");
  },
  review: async () => {
    await addTo(
      V.pending.items.map((i) => ({
        ...i,
        k100: (i.kcal / i.g) * 100,
        p100: (i.p / i.g) * 100,
        c100: (i.c / i.g) * 100,
        f100: (i.f / i.g) * 100,
      })),
    );
    V.pending = null;
    V.inline = false;
    closeSheet();
    toast("Repas ajouté");
    if (V.queue.length) setTimeout(nextMail, 400);
  },
};
export const inputs = {
  snapFile: async (el, x) => {
    const file = el.files && el.files[0];
    el.value = "";
    if (!file) return;
    V.inline = !!x.inline;
    V.slot = x.k || V.slot;
    if (V.inline) V.date = M.today();
    V.perr = "";
    V.busy = true;
    if (V.inline) document.dispatchEvent(new Event("ft-render"));
    else
      sheet(
        "Photo du repas",
        `<div class="busy"><i class="spin"></i><p>Analyse de ta photo…</p><p class="hint">La photo n'est gardée nulle part.</p></div>`,
      );
    try {
      paste(await Snap.analyser(file, V.inline ? V.pnote : ""));
      V.pnote = "";
    } catch (e) {
      if (V.inline) V.perr = e.message;
      else photo(e.message);
    } finally {
      V.busy = false;
      document.dispatchEvent(new Event("ft-render"));
    }
  },
  search: (el) => results(el.value),
  qty: qtyView,
  rev: (el, x) => {
    const i = V.pending.items[+x.n],
      g = E.parseNum(el.value);
    if (!g || g <= 0) return;
    const k = g / i.g;
    for (const f of ["kcal", "p", "c", "f", "lo", "hi"]) i[f] *= k;
    i.g = g;
    const t = E.sumItems(V.pending.items),
      s = (f) => V.pending.items.reduce((a, q) => a + q[f], 0);
    const box = el.closest(".revbox");
    box.querySelector(".num").innerHTML = `${fmt(t.kcal)}<small> kcal, entre ${fmt(s("lo"))} et ${fmt(s("hi"))}</small>`;
    i.guess = false;
    el.closest(".rev").querySelector("small").textContent = fmt(i.kcal) + " kcal";
    box.querySelector(".num + .hint").textContent = `Protéines ${fmt(t.p)} g, glucides ${fmt(t.c)} g, lipides ${fmt(t.f)} g`;
  },
};
