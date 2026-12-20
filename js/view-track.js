import * as E from "./engine.js";
import * as Setup from "./view-setup.js";
import { S, put, list, del, saveKv } from "./store.js";
import * as M from "./model.js";
import { EX, MUSCLES } from "./catalog.js";
import { $, esc, fmt, icon, info, field, rb, bar, sheet, closeSheet, toast, dateFr, signed, chart, copy } from "./ui.js";
export const V = { seg: "poids", range: 30, ex: null, week: null };
const PARTS = { waist: "Taille", chest: "Poitrine", shoulders: "Épaules", arm: "Bras", thigh: "Cuisse" };
const short = (k) => dateFr(E.keyTime(k), { day: "numeric", month: "short" });
const stat = (l, v) => `<div><dt>${l}</dt><dd>${v}</dd></div>`;
const wt = () => {
  const t = M.trend();
  if (!t.length) return "";
  const n = t[t.length - 1].avg,
    d = n - t[0].kg;
  return `<div class="card hero bigw"><p class="num">${fmt(n, 1)}<small> kg</small></p><p>${t.length > 1 ? `${signed(d) || "0"} kg depuis le ${short(t[0].date)}` : "Ton point de départ"}</p></div>`;
};
export const render = () =>
  `${field(
    "Suivi",
    "",
    `<div class="seg views" role="group" aria-label="Vue">${[
      ["poids", "Corps"],
      ["force", "Force"],
      ["bilan", "Bilan"],
    ]
      .map(([k, l]) => `<button data-a="seg" data-v="${k}" aria-pressed="${V.seg === k}">${l}</button>`)
      .join("")}</div>${V.seg === "poids" ? wt() : ""}`,
  )}${{ poids: body, force, bilan }[V.seg]()}`;
function body() {
  const tr = M.trend(),
    from = V.range ? E.addDays(M.today(), -V.range) : "0",
    w = tr.filter((x) => x.date >= from),
    rate = E.weeklyRate(M.weights(), M.today()),
    tgt = S.profile.targetKg,
    now = tr.length ? tr[tr.length - 1].avg : null,
    ms = list("measures").sort((a, b) => (a.date < b.date ? 1 : -1)),
    wa = ms.filter((m) => m.waist).reverse();
  // Projection : au rythme des 14 derniers jours, jamais présentée comme une promesse
  const proj = rate && tgt && now > tgt && rate.kg < -0.05 ? E.addDays(M.today(), Math.round(((now - tgt) / -rate.kg) * 7)) : null;
  return `<section class="card" data-key="kg"><div class="sh"><div><h2>Poids ${info("avg")}</h2><p>Points reliés en pointillés : chaque pesée. Ligne pleine : moyenne sur 7 jours, la vraie tendance.${tgt ? " Trait vert : ton objectif." : ""}</p></div></div>${
    w.length
      ? `${chart("cw", { line: w.map((x) => ({ x: E.keyTime(x.date), y: x.avg })), dots: w.map((x) => ({ x: E.keyTime(x.date), y: x.kg })), unit: "kg", aria: "Courbe du poids moyen sur 7 jours", goal: tgt })}<div class="seg">${[
          [7, "Semaine"],
          [30, "Mois"],
          [90, "3 mois"],
          [365, "Année"],
          [0, "Tout"],
        ]
          .map(([v, l]) => `<button data-a="range" data-v="${v}" aria-pressed="${V.range === v}">${l}</button>`)
          .join(
            "",
          )}</div>${w.length < 2 ? `<p class="hint">Une seule pesée sur cette période : pèse-toi demain matin, à jeun, pour voir la courbe se dessiner.</p>` : ""}`
      : `<p class="hint">${tr.length ? "Aucune pesée sur cette période : choisis une période plus longue." : "La courbe apparaît dès ta première pesée, à saisir dans l'onglet Jour."}</p>${
          tr.length
            ? `<div class="seg">${[
                [7, "Semaine"],
                [30, "Mois"],
                [90, "3 mois"],
                [365, "Année"],
                [0, "Tout"],
              ]
                .map(([v, l]) => `<button data-a="range" data-v="${v}" aria-pressed="${V.range === v}">${l}</button>`)
                .join("")}</div>`
            : ""
        }`
  }
  ${now !== null ? `<dl class="stats">${stat("Depuis le début", signed(now - tr[0].kg) + "<small> kg</small>")}${stat("Par semaine", rate ? signed(rate.kg, 2) + `<small> kg, ${signed(rate.pct, 1)} %</small>` : "–")}${tgt ? stat(`Reste vers ${fmt(tgt)} kg`, fmt(Math.max(0, now - tgt), 1) + "<small> kg</small>") : ""}</dl>${proj ? `<p class="hint">Au rythme des deux dernières semaines, ${fmt(tgt)} kg seraient atteints vers ${dateFr(E.keyTime(proj), { month: "long", year: "numeric" })}. C'est une projection : la perte ralentit en général avec le temps.</p>` : ""}${rate ? `<p class="hint">Repère : entre 0,5 et 1 % du poids par semaine préserve mieux le muscle.</p>` : `<p class="hint">Le rythme demande 3 pesées par semaine sur 14 jours.</p>`}` : ""}</section>
  ${wa.length > 1 ? `<section class="card" data-key="wst"><div class="sh"><div><h2>Tour de taille</h2><p>Le meilleur repère de la graisse du ventre</p></div></div>${chart("cwa", { line: wa.map((m) => ({ x: E.keyTime(m.date), y: m.waist })), unit: "cm", aria: "Courbe du tour de taille" })}<dl class="stats">${stat("Depuis la 1re mesure", signed(wa[wa.length - 1].waist - wa[0].waist, 1) + "<small> cm</small>")}${stat("Dernière", fmt(wa[wa.length - 1].waist, 1) + "<small> cm</small>")}</dl></section>` : ""}
  ${tr.length ? `<button class="card line go" data-a="allW"><div><b>Toutes les pesées</b><small>${tr.length} enregistrée${tr.length > 1 ? "s" : ""}</small></div>${icon("right")}</button>` : ""}
  <section class="card" data-key="mes"><div class="sh"><div><h2>Mensurations</h2><p>${ms.length ? "Dernière mesure et évolution" : "La taille suit la perte de graisse, le reste montre si le gabarit tient"}</p></div>${rb("measure", "plus", "Ajouter des mensurations", "", "tint")}</div>${S.profile.photoMes ? `<p class="hint">Estimation photo du ${short(S.profile.photoMes.date)} : ${Setup.mesLine(S.profile.photoMes)}. Fourchettes à titre indicatif, le mètre ruban fait foi.</p>` : ""}${
    ms.length
      ? Object.entries(PARTS)
          .map(([k, l]) => {
            const h = ms.filter((m) => m[k]);
            return h.length
              ? `<div class="row"><span><b>${l}</b></span><span class="val">${h.length > 1 ? `<em>${signed(h[0][k] - h[h.length - 1][k]) || "="}</em>` : ""}${fmt(h[0][k], 1)}<small> cm</small></span></div>`
              : "";
          })
          .join("")
      : ""
  }</section>`;
}
function force() {
  const intro = `<p class="hint">La force estimée, ou 1RM, est la charge que tu pourrais soulever une seule fois. L'app la calcule à partir de tes séries, par exemple 60 kg × 10 répétitions donnent environ ${fmt(E.e1rm(60, 10, S.settings.formula))} kg. Tu n'as jamais à la tester : elle sert seulement à voir si tu progresses sur un exercice, même quand tu changes de charge ou de nombre de répétitions.</p>`;
  const used = [...new Set(M.sessions().flatMap((s) => s.exercises.map((e) => e.id)))];
  if (!used.length)
    return `<section class="card"><h2>Force</h2>${intro}<p class="hint">Les courbes apparaissent après ta première séance.</p></section>`;
  if (!used.includes(V.ex)) V.ex = used[0];
  const best = (id, a, b) => {
      let v = 0;
      for (const s of M.sessions())
        if (s.date > a && s.date <= b)
          for (const e of s.exercises) if (e.id === id) v = Math.max(v, E.bestE1rm(e.sets, S.settings.formula) || 0);
      return v;
    },
    t = M.today(),
    m4 = E.addDays(t, -28),
    m8 = E.addDays(t, -56);
  const prog = used
    .map((id) => ({ id, now: best(id, m4, t), was: best(id, m8, m4) }))
    .filter((x) => x.now && x.was)
    .map((x) => ({ ...x, pct: ((x.now - x.was) / x.was) * 100 }))
    .sort((a, b) => b.pct - a.pct);
  const pts = M.sessions()
      .slice()
      .reverse()
      .map((s) => {
        const v = s.exercises
          .filter((e) => e.id === V.ex)
          .map((e) => E.bestE1rm(e.sets, S.settings.formula))
          .filter(Boolean);
        return v.length ? { x: s.start, y: Math.max(...v) } : null;
      })
      .filter(Boolean),
    r = M.records(V.ex),
    ws = E.weeklySets(M.sessions(), EX, E.weekStart(M.today()), M.today()),
    mx = Math.max(20, ...Object.values(ws));
  return `<section class="card" data-key="f"><div class="sh"><div><h2>Force estimée ${info("e1rm")}</h2><p>Par exercice, séance après séance</p></div></div>${intro}<label class="sr" for="exs">Exercice</label><select id="exs" data-i="exs">${used.map((i) => `<option value="${i}" ${i === V.ex ? "selected" : ""}>${esc(M.nameOf(i))}</option>`).join("")}</select>${pts.length > 1 ? chart("ce", { line: pts, unit: "kg", aria: "Courbe de la force estimée" }) : `<p class="hint">La courbe demande deux séances avec des séries de 12 répétitions ou moins.</p>`}${r.kg ? `<dl class="stats">${stat("Meilleure estimation", r.e1 ? fmt(r.e1.v, 1) + "<small> kg</small>" : "–")}${stat("Plus lourde série", `${fmt(r.kg.v, 2)}<small> kg × ${r.kg.reps}</small>`)}</dl>` : ""}</section>
  <section class="card" data-key="pr"><h2>Progression sur 4 semaines</h2><p class="hint">Force estimée des 4 dernières semaines comparée aux 4 précédentes. En perte de poids, garder sa force est déjà un bon résultat.</p>${
    prog.length
      ? prog
          .slice(0, 8)
          .map(
            (x) =>
              `<div class="row"><span><b>${esc(M.nameOf(x.id))}</b><small>${fmt(x.was, 1)} puis ${fmt(x.now, 1)} kg</small></span><span class="val ${x.pct >= -2 ? "ok" : "bad"}">${signed(x.pct, 1)}<small> %</small></span></div>`,
          )
          .join("")
      : `<p class="hint">Il faut au moins 5 semaines de séances pour comparer.</p>`
  }</section>
  <section class="card" data-key="v"><div class="sh"><div><h2>Séries par muscle ${info("volume")}</h2><p>Depuis lundi. Repère : 10 à 20 séries par muscle et par semaine.</p></div></div>${
    Object.keys(ws).length
      ? Object.entries(MUSCLES)
          .filter(([k]) => ws[k])
          .sort((a, b) => ws[b[0]] - ws[a[0]])
          .map(([k, l]) => `<div class="mus"><span>${l}</span>${bar(ws[k], mx, ws[k] >= 10 ? "p" : "")}<b>${fmt(ws[k], 1)}</b></div>`)
          .join("")
      : `<p class="hint">Aucune séance cette semaine.</p>`
  }</section>`;
}
function bilan() {
  const cur = E.weekStart(M.today());
  V.week = V.week || cur;
  const w = M.week(V.week),
    { out, m } = M.alerts(),
    isCur = V.week === cur,
    th = E.theoreticalNeeds(M.person()).tdee,
    n = Math.max(0, Math.min(14, m.days)),
    st = S.settings;
  const row = (l, v, i = "") => `<div class="row"><span>${l}${i}</span><span class="val">${v}</span></div>`,
    u = (v, k, d = 0) => (v === null || v === undefined ? "–" : `${fmt(v, d)}<small> ${k}</small>`),
    dl = (v, inv) => (v === null || v === undefined ? "" : `<em class="${(inv ? v > 0 : v < 0) ? "ok" : ""}">${signed(v) || "="}</em>`);
  // Détail de la semaine, calculé ici à partir des journées et des séances
  const end = E.addDays(V.week, 6),
    to = end > M.today() ? M.today() : end,
    days = [];
  for (let k = V.week; k <= to; k = E.addDays(k, 1)) {
    const d = S.days[k],
      t = d ? M.dayTotals(d) : null;
    if (t && t.kcal > 0) days.push({ d, t, g: M.goals(k) });
  }
  const ss = M.sessions().filter((s) => s.date >= V.week && s.date <= end),
    cardio = ss.reduce((a, s) => a + (s.cardio || []).reduce((b, c) => b + (c.min || 0), 0), 0),
    prs = ss.flatMap((s) => s.prs || []);
  const gk = days.length ? days.reduce((a, x) => a + x.g.kcal, 0) / days.length : null,
    pd = days.filter((x) => x.t.p >= 0.9 * x.g.protein).length,
    cd = days.filter((x) => x.t.c <= x.g.carbs).length,
    liq = days.reduce((a, x) => a + E.sumItems(M.hasDrink(x.d)).kcal, 0),
    wat = days.length ? days.reduce((a, x) => a + (x.d.water || 0), 0) / days.length / 1000 : null;
  const pct = w.avg && w.delta !== null ? (w.delta / (w.avg.kg - w.delta)) * 100 : null,
    tips = [];
  if (w.count < st.perWeek && !isCur)
    tips.push(
      `${st.perWeek - w.count} séance${st.perWeek - w.count > 1 ? "s" : ""} manquée${st.perWeek - w.count > 1 ? "s" : ""}. Si la semaine est chargée, la séance courte de 30 minutes garde l'essentiel.`,
    );
  if (days.length && pd < Math.min(5, days.length))
    tips.push(
      `Protéines atteintes ${pd} jour${pd > 1 ? "s" : ""} sur ${days.length}. Le bouton Compléter mes protéines, dans Jour, propose des portions qui tiennent dans le reste.`,
    );
  if (liq > 0) tips.push(`${fmt(liq)} kcal liquides cette semaine, alors que la règle est zéro.`);
  if (pct !== null && pct < -1)
    tips.push(
      `Perte de ${fmt(-pct, 1)} % du poids en une semaine : au-delà de 1 %, le muscle est moins bien protégé. Vérifie que tu manges bien tout ton objectif.`,
    );
  if (days.length && w.days < 5 && !isCur)
    tips.push(
      `${w.days} journée${w.days > 1 ? "s" : ""} complète${w.days > 1 ? "s" : ""} sur 7. La dépense mesurée a besoin de journées entières, même approximatives.`,
    );
  if (!tips.length && (w.count || days.length))
    tips.push(
      isCur
        ? "La semaine est en cours : le bilan se complète jour après jour."
        : "Rien à corriger : la semaine est tenue. Garde le même cap.",
    );
  return `${out.map((a) => `<section class="card alert ${a.bad ? "hot" : ""}"><h2>${a.t}</h2><p>${esc(a.x)}</p></section>`).join("")}
  <section class="card" data-key="w"><div class="sh">${rb("wk", "left", "Semaine précédente", 'data-n="-7"')}<div class="mid"><h2>${isCur ? "Semaine en cours" : "Semaine passée"}</h2><p>${short(w.start)} au ${short(w.end)}</p></div>${rb("wk", "right", "Semaine suivante", `data-n="7" ${isCur ? "disabled" : ""}`)}</div>
  ${tips.length ? `<div class="tips">${tips.map((t) => `<p>${t}</p>`).join("")}</div>` : ""}
  <h3>Entraînement</h3>${row("Séances", `${w.count}<small> / ${st.perWeek}</small>`)}${row("Temps total", u(w.min, "min"))}${row("Dont cardio", u(cardio, "min"))}${row("Charge soulevée", u(w.volume, "kg"))}${
    prs.length
      ? row(
          "Records",
          `${prs.length}<small> ${esc(
            prs
              .map((x) => M.nameOf(x.id))
              .slice(0, 2)
              .join(", "),
          )}</small>`,
        )
      : ""
  }
  <h3>Nutrition</h3>${row("Journées complètes", `${w.days}<small> / 7</small>`)}${row("Énergie moyenne", u(w.kcal, "kcal"))}${gk !== null && w.kcal !== null ? row("Écart à l'objectif", `${E.round(w.kcal - gk) > 0 ? "+" : ""}${fmt(w.kcal - gk)}<small> kcal par jour</small>`) : ""}${row("Protéines moyennes", u(w.protein, "g"))}${row("Objectif protéines atteint", `${pd}<small> / ${days.length} jours</small>`)}${row("Glucides sous le plafond", `${cd}<small> / ${days.length} jours</small>`)}${row("Eau moyenne", u(wat, "L", 1))}${row("Calories liquides", `<span class="${liq ? "bad" : "ok"}">${fmt(liq)}</span><small> kcal</small>`)}
  <h3>Corps</h3>${row("Poids moyen", dl(w.delta) + u(w.avg && w.avg.kg, "kg", 1))}${pct !== null ? row("Rythme de la semaine", `${signed(pct, 1)}<small> % du poids</small>`) : ""}${row("Tour de taille", dl(w.waistDelta) + u(w.waist, "cm", 1))}</section>
  ${st.full ? `<section class="card" data-key="d"><div class="sh"><div><h2>Dépense quotidienne ${info("tdee")}</h2><p>${m.ok ? "Mesurée sur tes données" : "Estimation, en attendant la mesure"}</p></div></div><p class="num">${fmt(m.ok ? m.tdee : th)}<small> kcal</small></p>${m.ok ? `<p class="hint">La formule donnait ${fmt(th)} kcal. ${st.auto ? "Ton objectif suit la mesure." : "Active le suivi automatique dans les réglages pour l'utiliser."}</p>` : `${bar(n, 14, "p")}<p class="hint">${n} jours sur 14, après une première semaine exclue. ${m.weighs} pesées sur 8.</p>`}</section>` : ""}
  <section class="card" data-key="a"><h2>Demander à Claude</h2><p class="hint">Copie tes données, puis colle-les dans ton projet Claude. Le bilan de la semaine contient déjà la consigne.</p><button class="btn main wide" data-a="askClaude" data-w="1">Bilan de la semaine</button><button class="btn wide" data-a="askClaude">Poser une question</button></section>`;
}
export const actions = {
  seeWeek: (x) => {
    V.seg = "bilan";
    V.week = x.w;
    S.settings.bilanSeen = E.weekStart(M.today());
    saveKv("settings");
    document.querySelector('#nav [data-v="suivi"]').click();
    return false;
  },
  seg: (x) => {
    V.seg = x.v;
  },
  range: (x) => {
    V.range = +x.v;
  },
  wk: (x) => {
    const n = E.addDays(V.week, +x.n);
    if (n <= E.weekStart(M.today())) V.week = n;
  },
  delW: async (x) => {
    await del("weights", x.id);
    actions.allW();
  },
  allW: () => {
    sheet(
      "Pesées",
      M.trend()
        .slice()
        .reverse()
        .slice(0, 200)
        .map(
          (x) =>
            `<div class="row" data-key="${x.date}"><span><b>${fmt(x.kg, 1)} kg</b><small>${dateFr(E.keyTime(x.date), { weekday: "short", day: "numeric", month: "short", year: "numeric" })}, moyenne ${fmt(x.avg, 1)}</small></span>${rb("delW", "trash", "Supprimer la pesée du " + short(x.date), `data-id="${x.date}"`)}</div>`,
        )
        .join("") || `<p class="hint">Aucune pesée.</p>`,
      { tall: true },
    );
    return false;
  },
  measure: () => {
    const t = S.measures[M.today()] || {},
      l = list("measures").sort((a, b) => (a.date < b.date ? 1 : -1));
    sheet(
      "Mensurations",
      `<p class="hint">Mètre horizontal, sans serrer, toujours au même endroit. Taille au niveau du nombril, en fin d'expiration.</p><form data-f="measure"><div class="grid2">${Object.entries(
        PARTS,
      )
        .map(([k, n]) => {
          const p = l.find((m) => m[k]);
          return `<div><label for="m${k}">${n} (cm)</label><input id="m${k}" inputmode="decimal" autocomplete="off" value="${t[k] ? String(t[k]).replace(".", ",") : ""}" placeholder="${p ? fmt(p[k], 1) : ""}"></div>`;
        })
        .join("")}</div><button class="btn main wide">Enregistrer</button></form>`,
    );
    return false;
  },
  askClaude: async (x) => {
    const t = M.claudeContext(!!x.w);
    if (await copy(t)) toast("Données copiées. Colle-les dans Claude.");
    else sheet("Données à copier", `<textarea rows="14" readonly aria-label="Données">${esc(t)}</textarea>`);
    return false;
  },
};
export const forms = {
  measure: async () => {
    const o = { date: M.today() };
    for (const k of Object.keys(PARTS)) {
      const v = E.parseNum($("#m" + k).value);
      if (v !== null) {
        if (v < 15 || v > 300) {
          toast(`${PARTS[k]} : indique une valeur entre 15 et 300 cm`);
          return false;
        }
        o[k] = v;
      }
    }
    if (Object.keys(o).length < 2) {
      toast("Indique au moins une mesure");
      return false;
    }
    await put("measures", o);
    closeSheet();
    toast("Mensurations enregistrées");
  },
};
export const inputs = {
  exs: (el) => {
    V.ex = el.value;
    return true;
  },
};
