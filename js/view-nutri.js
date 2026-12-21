// Onglet Nutrition : objectifs expliqués, 7 derniers jours, sources de protéines, repas types, liste de courses
import * as E from "./engine.js";
import { S, list, del } from "./store.js";
import * as M from "./model.js";
import { nextSlot, V, reviewBody, shortcutUrl, SCANNER_URL, shotBtn } from "./view-day.js";
import { emo } from "./fun.js";
import { decrire } from "./describe.js";
import * as Snap from "./snap.js";
import * as F from "./foods.js";
import { $, esc, fmt, icon, info, field, rb, bar, dateFr, toast, copy } from "./ui.js";
// Photo du repas : tout se passe ici, de la prise de vue à l'ajout
let pick = null;
const NAMES = { r1: "Repas 1", r2: "Repas 2", r3: "Repas 3", r4: "Repas 4", r5: "Repas 5", ex: "Extras" };
let mode = null,
  draft = "";
function snap(next) {
  const st = S.settings,
    k = pick || next,
    ks = [...["r1", "r2", "r3", "r4", "r5"].slice(0, st.meals), "ex"],
    m = mode || (st.photoAI ? "photo" : "texte"),
    sc = st.photoVia === "raccourci",
    srv = st.photoVia === "serveur",
    err = V.perr ? `<p class="hint bad">${esc(V.perr)}</p>` : "";
  const tabs = [...(st.photoAI ? [["photo", "📸 Photo"]] : []), ["texte", "✍️ Décrire"], ["chercher", "🔎 Chercher"]];
  let body;
  if (V.pending && V.inline) body = `${reviewBody()}<button class="btn wide" data-a="nRevOff">Annuler</button>`;
  else if (V.busy && V.inline)
    body = `<div class="busy"><i class="spin"></i><p>Analyse en cours…</p><p class="hint">Quelques secondes. Rien n'est gardé sur le serveur.</p></div>`;
  else if (m === "texte")
    body = `<form data-f="describe"><textarea id="desc" data-i="draft" rows="3" aria-label="Description du repas" placeholder="200 g de poulet, 150 g de riz, 1 c. à soupe d'huile d'olive, un yaourt">${esc(draft)}</textarea>${err}<button class="btn main wide">Calculer les calories</button></form>${st.photoAI && Snap.pret() ? `<button class="btn soft wide" data-a="descAi">✨ Analyser avec l'IA</button>` : ""}<p class="hint">Écris ou dicte avec le micro du clavier 🎙️. Calculer : l'app compte tout de suite sur la table Ciqual, sans réseau.${st.photoAI ? (Snap.pret() ? " Analyser avec l'IA : ton serveur décompose les plats composés (carbonara, lasagnes…) et répond en quelques secondes, sans quitter l'app." : " Pour l'analyse IA sans quitter l'app, installe ton serveur dans Réglages, Analyse photo.") : ""}</p>`;
  else if (m === "chercher")
    body = `<button class="btn main wide" data-a="add" data-today="1" data-k="${k}">🔎 Chercher un aliment</button><p class="hint">Recherche dans la table Ciqual, tes favoris et le code-barres.</p>`;
  else if (srv)
    body = `<input id="pnote" data-i="pnote" maxlength="200" autocomplete="off" placeholder="Une précision ? (cuit à l'huile, sans sauce…)" aria-label="Précision sur le repas" value="${esc(V.pnote || "")}">${shotBtn(k, "main wide", "📸 Prendre la photo", true)}${err}<p class="hint">La photo est réduite sur ton téléphone, part chiffrée vers ton serveur, est analysée puis oubliée. Tu vérifies les quantités avant d'ajouter.</p><p class="hint">Plus précis : envoie la photo à Claude dans l'app Claude avec « ajoute à FitTrack ». Le repas arrive ici tout seul (connecteur à brancher une fois dans Réglages).</p>`;
  else
    body = `<div class="two"><a class="btn main" href="${sc ? shortcutUrl() : SCANNER_URL}" ${sc ? "" : 'target="_blank" rel="noopener"'}>📸 Prendre la photo</a><button class="btn soft" data-a="pasteAi" data-inline="1" data-k="${k}">📋 Coller</button></div>${err}<p class="hint">${sc ? "Le raccourci prend la photo, l'analyse et copie le résultat. Reviens ici et touche Coller." : "La page Claude prend la photo et l'analyse. Touche Copier pour FitTrack, reviens ici et touche Coller."} La photo n'est gardée nulle part : seul le résultat écrit reste.</p><details><summary>Le bouton Coller ne marche pas</summary><textarea id="ptxt" rows="4" aria-label="Résultat à coller" placeholder="Colle le résultat ici"></textarea><button class="btn wide" data-a="pasteTxt" data-inline="1">Lire ce texte</button></details>`;
  return `<section class="card snap" data-key="snap"><div class="sh"><div><h2>Ajouter un repas</h2><p>${NAMES[k]}, aujourd'hui</p></div></div><div class="seg">${ks.map((q) => `<button data-a="nPick" data-k="${q}" aria-pressed="${q === k}">${st.meals > 3 ? NAMES[q].replace("Repas ", "R") : NAMES[q]}</button>`).join("")}</div>${V.pending && V.inline ? "" : `<div class="modes">${tabs.map(([q, l]) => `<button data-a="nMode" data-v="${q}" aria-pressed="${q === m}">${l}</button>`).join("")}</div>`}${body}</section>`;
}
const D = 7,
  short = (k) => dateFr(E.keyTime(k), { weekday: "narrow" });
function week() {
  const t = M.today(),
    out = [];
  for (let i = D - 1; i >= 0; i--) {
    const date = E.addDays(t, -i),
      d = S.days[date],
      tot = d ? M.dayTotals(d) : null,
      g = M.goals(date);
    out.push({ date, d, t: tot, g, has: !!(tot && tot.kcal > 0) });
  }
  return out;
}
function chart(w) {
  const H = 150,
    top = Math.max(...w.map((x) => Math.max(x.g.kcal, x.t ? x.t.kcal : 0))) * 1.1,
    Y = (v) => H - (v / top) * H,
    bw = 100 / D;
  return `<svg class="kbar" viewBox="0 0 100 ${H + 18}" preserveAspectRatio="none" role="img" aria-label="Calories des 7 derniers jours comparées à l'objectif">${w
    .map((x, i) => {
      const v = x.t ? x.t.kcal : 0,
        y = Y(v);
      return `${v ? `<rect class="${v > x.g.kcal * 1.05 ? "over" : ""}" x="${(i * bw + bw * 0.2).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.6).toFixed(1)}" height="${(H - y).toFixed(1)}" rx="1.5"/>` : ""}<path class="goal" d="M${(i * bw + bw * 0.08).toFixed(1)} ${Y(x.g.kcal).toFixed(1)}h${(bw * 0.84).toFixed(1)}"/>`;
    })
    .join(
      "",
    )}</svg><div class="kdays">${w.map((x) => `<span${x.date === M.today() ? ' class="on"' : ""}>${short(x.date)}</span>`).join("")}</div>`;
}
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
export function render() {
  const g = M.goals(),
    td = S.days[M.today()],
    t = td ? M.dayTotals(td) : { kcal: 0, p: 0, c: 0, f: 0 },
    w = week(),
    f = w.filter((x) => x.has),
    tr = M.isTraining(M.today());
  const pDays = f.filter((x) => x.t.p >= 0.9 * x.g.protein).length,
    liq = f.reduce((a, x) => a + E.sumItems(M.hasDrink(x.d)).kcal, 0),
    gap = avg(f.map((x) => x.t.kcal - x.g.kcal));
  const m = (l, v, goal, u, k, cls) =>
    `<div class="mac"><p><span>${l} ${k ? info(k) : ""}</span><b>${fmt(v)}<small> / ${fmt(goal)} ${u}</small></b></p>${bar(v, goal, cls)}</div>`;
  const items = f.flatMap((x) => M.dayItems(x.d)),
    src = new Map();
  for (const i of items) {
    if (!i.g || i.liquid) continue;
    const s = src.get(i.name) || { name: i.name, p: 0, kcal: 0, g: 0, n: 0 };
    s.p += i.p;
    s.kcal += i.kcal;
    s.g += i.g;
    s.n++;
    src.set(i.name, s);
  }
  const best = [...src.values()].sort((a, b) => b.p - a.p).slice(0, 6),
    shop = [...src.values()].sort((a, b) => b.g - a.g).slice(0, 15),
    favs = list("favs").sort((a, b) => (b.used || 0) - (a.used || 0)),
    slot = nextSlot();
  const txt = shop.map((s) => `${s.name} : ${s.g >= 1000 ? fmt(s.g / 1000, 1) + " kg" : fmt(Math.round(s.g / 10) * 10) + " g"}`).join("\n");
  return `${field("Nutrition", tr ? "Jour d'entraînement" : "Jour de repos")}
  ${snap(slot)}
  <section class="card" data-key="obj"><div class="sh"><div><h2>Aujourd'hui</h2><p>${fmt(Math.max(0, g.kcal - t.kcal))} kcal restantes sur ${fmt(g.kcal)}</p></div></div><div class="macs">${m("Énergie", t.kcal, g.kcal, "kcal", "kcal", "p")}${m("Protéines", t.p, g.protein, "g", "protein", "p")}${m("Glucides", t.c, g.carbs, "g", "", t.c > g.carbs ? "c over" : "c")}${m("Lipides", t.f, g.fat, "g", "", "f")}</div><p class="hint">Glucides plafonnés à ${fmt(g.carbs)} g ${tr ? "les jours de séance" : "les jours de repos"}, lipides au moins ${fmt(g.fat)} g. Le détail de chaque calcul s'ouvre avec le point d'interrogation.</p></section>
  <section class="card" data-key="w"><div class="sh"><div><h2>7 derniers jours</h2><p>Barres : ce que tu as mangé. Traits : l'objectif du jour.</p></div></div>${chart(w)}
  ${f.length ? `<dl class="stats"><div><dt>Calories moyennes</dt><dd>${fmt(avg(f.map((x) => x.t.kcal)))}<small> kcal</small></dd></div><div><dt>Écart à l'objectif</dt><dd>${E.round(gap) > 0 ? "+" : ""}${fmt(gap)}<small> kcal/j</small></dd></div><div><dt>Protéines moyennes</dt><dd>${fmt(avg(f.map((x) => x.t.p)))}<small> g</small></dd></div><div><dt>Objectif protéines</dt><dd>${pDays}<small> / ${f.length} jours</small></dd></div><div><dt>Glucides moyens</dt><dd>${fmt(avg(f.map((x) => x.t.c)))}<small> g</small></dd></div><div><dt>Calories liquides</dt><dd class="${liq ? "bad" : "ok"}">${fmt(liq)}<small> kcal</small></dd></div></dl>` : `<p class="hint">Les moyennes apparaissent dès le premier repas saisi.</p>`}</section>
  <section class="card" data-key="src"><h2>Tes sources de protéines</h2><p class="hint">Sur 7 jours, avec la densité : grammes de protéines pour 100 kcal. Au-dessus de 10, l'aliment nourrit beaucoup pour peu de calories.</p>${best.length ? best.map((s) => `<div class="row"><i class="fe">${emo(s.name)}</i><span><b>${esc(s.name)}</b><small>${fmt(s.p)} g de protéines, ${s.n} fois</small></span><span class="val">${fmt((s.p / s.kcal) * 100, 1)}<small> g/100 kcal</small></span></div>`).join("") : `<p class="hint">Rien encore cette semaine.</p>`}</section>
  <section class="card" data-key="fav"><div class="sh"><div><h2>Repas types</h2><p>${favs.length ? `Un toucher l'ajoute au ${slot === "ex" ? "extras" : "repas " + slot.slice(1)} d'aujourd'hui` : "Enregistre un repas depuis Jour, menu ··· d'un repas"}</p></div></div>${favs
    .map((x) => {
      const s = E.sumItems(x.items);
      return `<div class="rec"><button class="row" data-a="useFav" data-today="1" data-k="${slot}" data-id="${esc(x.id)}"><i class="fe">${emo(x.items[0] ? x.items[0].name : x.name)}</i><span><b>${esc(x.name)}</b><small>${fmt(s.kcal)} kcal, ${fmt(s.p)} g de protéines</small></span>${icon("plus")}</button>${rb("nFavDel", "trash", "Supprimer " + x.name, `data-id="${esc(x.id)}"`)}</div>`;
    })
    .join("")}</section>
  <section class="card" data-key="shop"><div class="sh"><div><h2>Liste de courses</h2><p>Pour refaire les 7 derniers jours</p></div>${shop.length ? `<button class="pill" data-a="nShop" data-c="${esc(txt)}">${icon("share")}Envoyer</button>` : ""}</div>${shop.length ? shop.map((s) => `<div class="row"><i class="fe">${emo(s.name)}</i><span><b>${esc(s.name)}</b></span><span class="val">${s.g >= 1000 ? `${fmt(s.g / 1000, 1)}<small> kg</small>` : `${fmt(Math.round(s.g / 10) * 10)}<small> g</small>`}</span></div>`).join("") : `<p class="hint">La liste se remplit avec ce que tu saisis.</p>`}</section>`;
}
export const inputs = {
  draft: (el) => {
    draft = el.value;
  },
  pnote: (el) => {
    V.pnote = el.value;
  },
};
export const forms = {
  describe: async () => {
    draft = $("#desc").value;
    try {
      const r = await decrire(draft);
      V.pending = r;
      V.inline = true;
      V.date = M.today();
      V.slot = pick || nextSlot();
      V.perr = "";
    } catch (e) {
      V.perr = e.message;
    }
  },
};
export const actions = {
  descAi: async () => {
    draft = $("#desc").value;
    if (!draft.trim()) return void (V.perr = "Décris d'abord ton repas.");
    V.busy = V.inline = true;
    V.perr = "";
    document.dispatchEvent(new Event("ft-render"));
    try {
      const r = F.parseAnalysis(await Snap.texte(draft));
      V.pending = r;
      V.date = M.today();
      V.slot = pick || nextSlot();
    } catch (e) {
      V.perr = e.message;
      V.inline = false;
    } finally {
      V.busy = false;
    }
  },
  nMode: (x) => {
    mode = x.v;
    V.perr = "";
  },
  nPick: (x) => {
    pick = x.k;
    if (V.inline && V.pending) V.slot = x.k;
  },
  nRevOff: () => {
    V.pending = null;
    V.inline = false;
    V.perr = "";
  },
  nFavDel: async (x) => {
    await del("favs", x.id);
    toast("Repas type supprimé");
  },
  nShop: async (x) => {
    try {
      if (navigator.share) await navigator.share({ text: "Courses FitTrack\n" + x.c });
      else toast((await copy(x.c)) ? "Liste copiée" : "Copie impossible");
    } catch (e) {
      if (e.name !== "AbortError") toast((await copy(x.c)) ? "Liste copiée" : "Copie impossible");
    }
    return false;
  },
};
