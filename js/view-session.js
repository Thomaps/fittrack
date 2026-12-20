import { MUSCLE_EMO } from "./fun.js";
import * as E from "./engine.js";
import { S, saveKv, saveSoon, finishSession, del } from "./store.js";
import * as M from "./model.js";
import { EX, EXERCISES, MUSCLES, JOINTS, EQUIP, CARDIO, newItem, DEFAULT_PROGRAM, BEGINNER_PROGRAM } from "./catalog.js";
import { canCardio, canDo, adaptProgram } from "./gym.js";
import { PIC, VID, howTo, videoUrl } from "./guide.js";
import { kilo } from "./mascot.js";
import { party } from "./view-goals.js";
import { $, esc, fmt, icon, info, field, rb, bar, sheet, closeSheet, toast, dateFr, cap, clock, uid, confirmSheet } from "./ui.js";
import * as P from "./plus.js";
const U = { short: false, day: null, energy: null, sleep: "", pains: [], swap: null, edit: null };
const save = () => saveKv("active");
const kgTxt = (s) => (s.kg ? fmt(s.kg, 2) + " × " : "") + s.reps;
const WHY = {
  up: ["Charge en hausse", "ok"],
  reps: ["Une rép. de plus", ""],
  hold: ["Même charge", ""],
  down: ["Charge réduite", "bad"],
  back: ["Reprise, 80 %", ""],
};

function build(d, o = {}) {
  return {
    id: d.id,
    name: d.name,
    items: (o.short ? P.shortItems(d.items).items : d.items).map((i) => buildEx(i, o.back)),
    cardio: d.cardio && !o.short ? [{ ...d.cardio, effort: "modere", watts: null, hr: null, done: false }] : [],
  };
}
function buildEx(i, back) {
  const last = M.lastFor(i.id),
    n = last && E.nextLoad(last.sets, { min: i.min, max: i.max, loads: M.loadsFor(i.id), assist: EX[i.id].assist }),
    prev = last ? last.sets.filter((s) => s.type !== "W") : [];
  // Reprise : 80 % de la charge et une série de moins, pendant 7 jours
  if (back && n) {
    n.kg = P.repriseLoad(n.kg, M.loadsFor(i.id), EX[i.id].assist);
    n.reps = i.min;
    n.why = "back";
  }
  return {
    id: i.id,
    min: i.min,
    max: i.max,
    rest: i.rest,
    why: n ? n.why : null,
    sets: Array.from({ length: back ? Math.max(2, i.sets - 1) : i.sets }, (_, k) => ({
      type: "N",
      kg: n ? n.kg : null,
      reps: n ? n.reps : i.min,
      rir: null,
      done: false,
      prev: prev[k] ? { kg: prev[k].kg, reps: prev[k].reps } : null,
    })),
  };
}
export function refresh(ids) {
  if (!S.active) return;
  S.active.exercises = S.active.exercises.map((e) =>
    !ids.includes(e.id) || e.sets.some((s) => s.done)
      ? e
      : { ...buildEx({ id: e.id, sets: e.sets.length, min: e.min, max: e.max, rest: e.rest }), k: e.k },
  );
  save();
}
let jump = false;
// Amène l'exercice ouvert sous l'en-tête, sans sauter si tout est déjà visible
export function mounted() {
  if (!jump) return;
  jump = false;
  const c = document.querySelector(".exo"),
    l = document.querySelector(".live");
  if (c && l)
    window.scrollTo({
      top: Math.max(0, c.getBoundingClientRect().top + scrollY - l.offsetHeight - 10),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
}
export function render() {
  return S.active ? active() : home();
}
// Durée prévue : 45 s par série, plus le repos, plus le cardio, arrondie à 5 min
const lasts = (d) => {
  const m = Math.round((d.items.reduce((a, i) => a + i.sets * (45 + i.rest), 0) / 60 + (d.cardio ? d.cardio.min : 0)) / 5) * 5;
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? " " + String(m % 60).padStart(2, "0") : ""}`;
};
function home() {
  const nx = M.nextDay(),
    ss = M.sessions(),
    f = { deload: M.alerts().out.some((a) => a.deload) },
    wk = ss.filter((s) => s.date >= E.weekStart(M.today())).length,
    goal = S.settings.perWeek;
  const th = (id) => `<img class="th" src="img/ex/${PIC[id][0]}-2.webp" width="380" height="300" alt="" loading="lazy" decoding="async">`;
  return `${field("Séance", `<button class="where" data-a="gyms">${esc(M.gym().name)}${icon("down")}</button>`, `<div class="card hero"><div class="nx"><div><p>Prochaine séance</p><h2>${esc(nx.name)}</h2><p>${nx.items.length} exercices, environ ${lasts(nx)}</p></div>${S.settings.game ? kilo("open", "lift", S.rewards.item) : ""}</div><button class="btn main wide" data-a="prep" data-id="${nx.id}">Commencer</button></div>`, "next")}
  <section class="card list" data-key="nx">${nx.items.map((i) => `<button class="row" data-a="seeEx" data-id="${i.id}">${th(i.id)}<span><b>${esc(M.nameOf(i.id))}</b><small>${i.sets} séries de ${i.min} à ${i.max}</small></span>${icon("right")}</button>`).join("")}${nx.cardio ? `<div class="row"><i class="th">${icon("play")}</i><span><b>${CARDIO[nx.cardio.kind]}</b><small>${nx.cardio.min} min, pour finir</small></span></div>` : ""}</section>
  ${P.repriseFrom(ss, M.today()) ? `<p class="hint">Semaine de reprise : après plus de 10 jours sans séance, les charges proposées sont à 80 % avec une série de moins, pendant 7 jours.</p>` : ""}${f.deload ? `<p class="hint bad">Force en baisse et énergie basse sur trois séances : une semaine allégée est à envisager. Détails dans Suivi, Bilan.</p>` : ""}
  ${S.settings.game ? "" : `<section class="card line"><div><b>Cette semaine</b><small>${wk} séance${wk > 1 ? "s" : ""} sur ${goal}</small></div><div class="dots" aria-hidden="true">${Array.from({ length: Math.max(goal, wk) }, (_, i) => `<i class="${i < wk ? "on" : ""}"></i>`).join("")}</div></section>`}
  <section class="card"><div class="sh"><h2>${S.settings.full ? "Programme" : "Autres séances"}</h2><button class="pill" data-a="prog">Modifier</button></div>${S.program
    .filter((d) => d.id !== nx.id)
    .map(
      (d) =>
        `<button class="row" data-a="prep" data-id="${d.id}"><span><b>${esc(d.name)}</b><small>${d.items.length} exercices, ${S.settings.full ? `${d.items.reduce((a, i) => a + i.sets, 0)} séries` : lasts(d)}</small></span>${icon("right")}</button>`,
    )
    .join("")}</section>
  <button class="card line go" data-a="lib"><div><b>Tous les exercices</b><small>${EXERCISES.length} exercices avec schéma, classés par muscle</small></div>${icon("right")}</button>
  <section class="card"><div class="sh"><h2>Historique</h2></div>${
    ss.length
      ? ss
          .slice(0, S.settings.full ? 8 : 3)
          .map(
            (s) =>
              `<button class="row" data-a="seeSession" data-id="${esc(s.id)}"><span><b>${esc(s.name)}</b><small>${cap(dateFr(s.start, { weekday: "short", day: "numeric", month: "short" }))}, ${s.min} min</small></span><span class="val">${fmt(M.lifted(s))}<small> kg</small></span></button>`,
          )
          .join("")
      : `<p class="hint">Ta première séance apparaîtra ici. Règle tes charges une fois, l'app s'en souvient ensuite.</p>`
  }</section>`;
}
function prep(id) {
  if (id) U.day = id;
  const d = S.program.find((x) => x.id === U.day);
  const seg = (k, v, l) =>
    `<button type="button" data-a="chk" data-k="${k}" data-v="${v}" aria-pressed="${k === "energy" ? U.energy === +v : U.pains.includes(v)}">${l}</button>`;
  const back = P.repriseFrom(M.sessions(), M.today()),
    sh = P.shortItems(d.items),
    dur = `<h3>Durée</h3><div class="seg"><button type="button" data-a="chkShort" data-v="" aria-pressed="${!U.short}">Normale, ${lasts(d)}</button><button type="button" data-a="chkShort" data-v="1" aria-pressed="${U.short}">Courte, ${sh.min} min</button></div><p class="hint">${U.short ? `${sh.items.length} premiers exercices, 3 séries au plus, sans cardio.` : "Tout le programme du jour."}${back ? " Semaine de reprise : 80 % des charges et une série de moins." : ""}</p>`;
  if (!S.settings.full)
    return sheet(
      d.name,
      `${dur}<h3>Comment tu te sens ?</h3><div class="seg">${[
        [2, "Fatigué"],
        [3, "Normal"],
        [5, "En forme"],
      ]
        .map(([v, l]) => seg("energy", v, l))
        .join("")}</div><h3>Une douleur aujourd'hui ?</h3><div class="chips">${Object.entries(JOINTS)
        .map(([k, l]) => seg("pains", k, l).replace("<button", '<button class="pill"'))
        .join(
          "",
        )}</div><p class="hint">${U.pains.length ? "Les exercices qui sollicitent cette zone seront signalés. En cas de douleur vive ou qui dure, arrête et consulte." : "Sans douleur, démarre directement."}</p><button class="btn main wide" data-a="startSession">Démarrer</button>`,
    );
  sheet(
    d.name,
    `${dur}<h3>Énergie</h3><div class="seg">${[1, 2, 3, 4, 5].map((v) => seg("energy", v, v)).join("")}</div><p class="hint">1 épuisé, 5 en pleine forme</p><label for="sl">Sommeil (heures)</label><input id="sl" data-i="sleep" inputmode="decimal" autocomplete="off" value="${esc(U.sleep)}" placeholder="7,5"><h3>Gêne articulaire aujourd'hui</h3><div class="chips">${Object.entries(
      JOINTS,
    )
      .map(([k, l]) => seg("pains", k, l).replace("<button", '<button class="pill"'))
      .join(
        "",
      )}</div>${U.pains.length ? `<p class="hint">Les exercices qui sollicitent cette zone seront signalés, avec un remplacement possible. En cas de douleur vive ou qui dure, arrête et consulte.</p>` : ""}<button class="btn main wide" data-a="startSession">Démarrer la séance</button>`,
  );
}
// Schéma, consignes et lien vidéo. Les images sont dans l'app, seule la vidéo demande du réseau.
function guide(id) {
  const p = PIC[id],
    h = howTo(id);
  return `${p ? `<figure class="geste"><img src="img/ex/${p[0]}-1.webp" width="380" height="300" alt="Position de départ" decoding="async"><img src="img/ex/${p[0]}-2.webp" width="380" height="300" alt="Position d'arrivée" decoding="async">${p[1] ? `<figcaption>${esc(p[1])}</figcaption>` : ""}</figure>` : ""}<dl class="how"><div><dt>Placement</dt><dd>${h[0]}</dd></div><div><dt>Mouvement</dt><dd>${h[1]}</dd></div><div class="err2"><dt>À éviter</dt><dd>${h[2]}</dd></div></dl><a class="btn wide" href="${videoUrl(id)}" target="_blank" rel="noopener">${icon("play")}${VID[id] ? "Voir la vidéo" : "Chercher une vidéo"}</a><p class="hint">${VID[id] ? "Démonstration de Renaissance Periodization, en anglais. " : ""}S'ouvre dans YouTube, avec du réseau.</p>`;
}
const isJoint = (x) => (S.active && S.active.check.pains.filter((p) => x && x.j.includes(p))) || [];
function active() {
  const a = S.active,
    done = a.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0),
    tot = a.exercises.reduce((n, e) => n + e.sets.length, 0),
    cur = a.exercises.findIndex((q) => q.sets.some((z) => !z.done));
  return `<div class="live"><div><h1>${esc(a.name)}</h1><p><span id="elapsed" data-sig="t">${clock(Date.now() - a.start)}</span> ${done} / ${tot} séries</p></div><button class="btn main" data-a="finish">Terminer</button>${bar(done, tot, "p")}</div>
  ${a.exercises.map((e, n) => (S.settings.full || (U.open ? e.k === U.open : n === (cur < 0 ? a.exercises.length - 1 : cur)) ? exo(e, n, n === cur) : mini(e, n))).join("")}
  ${S.settings.full ? `<button class="btn wide" data-a="pickEx" data-m="add">${icon("plus")}Ajouter un exercice</button>` : ""}
  ${a.cardio.map(cardio).join("")}${S.settings.full ? `<button class="btn wide" data-a="addCardio">${icon("plus")}Ajouter du cardio</button>` : `<div class="two adds"><button class="btn" data-a="pickEx" data-m="add">${icon("plus")}Exercice</button><button class="btn" data-a="addCardio">${icon("plus")}Cardio</button></div>`}
  <button class="btn wide quiet" data-a="askDrop">Abandonner la séance</button>`;
}
// Exercice replié : une ligne, un toucher pour l'ouvrir
function mini(e, n) {
  e.k = e.k || uid();
  const d = e.sets.filter((s) => s.done).length,
    t = e.sets.length,
    ok = t > 0 && d === t;
  return `<button class="card line go mini ${ok ? "did" : ""}" data-key="m${e.k}" data-a="openEx" data-id="${e.k}"><div><b>${esc(EX[e.id].name)}</b><small>${ok ? "Terminé" : d ? `${d} / ${t} séries` : `${t} séries de ${e.min} à ${e.max}`}</small></div>${icon(ok ? "check" : "right")}</button>`;
}
function exo(e, n, now) {
  const full = S.settings.full,
    past = e.sets.some((q) => q.prev),
    first = !full && !M.sessions().length && !S.active.exercises.some((q) => q.sets.some((z) => z.done));
  const x = EX[e.id],
    pain = isJoint(x),
    cur = e.sets.findIndex((s) => !s.done),
    fini = e.sets.length > 0 && cur < 0,
    w = WHY[e.why],
    mc = M.gym().machines[e.id],
    mt = mc ? [mc.seat && "Siège " + mc.seat, mc.note].filter(Boolean).join(", ") : "";
  e.k = e.k || uid();
  return `<section class="card exo" data-key="${e.k}"><div class="sh"><div><h2><button data-a="seeEx" data-id="${e.id}"><span class="se">${MUSCLE_EMO[x.muscle] || "🏋️"}</span>${esc(x.name)}</button></h2><p>${fini ? `<em class="ok">${icon("check")}Terminé</em>` : `${e.min} à ${e.max} reps, repos ${clock(e.rest * 1000)}`}</p></div>${full ? rb("pickEx", "swap", "Remplacer " + x.name, `data-m="swap" data-n="${n}"`) : ""}${rb("exMenu", "more", "Options, " + x.name, `data-n="${n}"`)}</div>
  ${full ? "" : `<button class="demo" data-a="seeEx" data-id="${e.id}" aria-label="Voir le geste en détail"><img src="img/ex/${PIC[e.id][0]}-1.webp" width="380" height="300" alt="" decoding="async"><img src="img/ex/${PIC[e.id][0]}-2.webp" width="380" height="300" alt="" decoding="async"></button>${PIC[e.id][1] ? `<p class="hint">${PIC[e.id][1]}</p>` : ""}`}<button class="tag see" data-a="seeEx" data-id="${e.id}">${icon("play")}Voir le geste</button>${w && !fini ? `<button class="tag ${w[1]}" data-a="info" data-k="progress">${w[0]}</button>` : ""}${pain.length ? `<button class="tag bad" data-a="pickEx" data-m="swap" data-n="${n}">Sollicite : ${pain.map((p) => JOINTS[p].toLowerCase()).join(", ")}. Remplacer</button>` : ""}
  ${mt ? `<button class="mnote" data-a="machine" data-id="${e.id}">${icon("gear")}${esc(mt)}</button>` : ""}${first ? `<p class="coach">Commence léger : une charge que tu pourrais soulever 2 ou 3 fois de plus à la fin de la série. Écris-la, fais ta série, puis touche la coche. Le repos démarre tout seul.</p>` : ""}<div class="sets ${full ? "" : past ? "easy" : "easy new"}" role="group" aria-label="Séries"><div class="hd"><span>Série</span>${full || past ? "<span>Avant</span>" : ""}<span>${x.dual ? "kg / halt." : x.assist ? "kg aide" : "kg"}</span><span>Reps</span>${full ? `<span><button data-a="info" data-k="rir" aria-label="RIR, explication">RIR</button></span>` : ""}<span></span></div>
  ${e.sets
    .map((s, k) => {
      const num = e.sets.slice(0, k + 1).filter((q) => q.type === "N").length,
        id = `data-n="${n}" data-k="${k}"`;
      return `<div class="set ${s.done ? "ok" : k === cur && now ? "cur" : ""}"><button class="ty ${s.type}" data-a="setType" ${id} aria-label="Type de série : ${{ W: "échauffement", N: "effective", D: "dégressive" }[s.type]}">${s.type === "W" ? "É" : s.type === "D" ? "D" : num}</button>${full || past ? `<span class="prev">${s.prev ? kgTxt(s.prev) : "–"}</span>` : ""}<input data-i="set" ${id} data-f="kg" inputmode="decimal" autocomplete="off" aria-label="Charge, série ${k + 1}" value="${s.kg === null ? "" : String(s.kg).replace(".", ",")}"><input data-i="set" ${id} data-f="reps" inputmode="numeric" autocomplete="off" aria-label="Répétitions, série ${k + 1}" value="${s.reps ?? ""}">${full ? `<input data-i="set" ${id} data-f="rir" inputmode="numeric" autocomplete="off" placeholder="–" aria-label="Répétitions en réserve, série ${k + 1}" value="${s.rir ?? ""}">` : ""}<button class="tk" data-a="tick" ${id} aria-pressed="${s.done}" aria-label="Valider la série ${k + 1}">${icon("check")}</button></div>`;
    })
    .join("")}</div>
  ${x.cue && now && !e.sets.some((s) => s.done) ? `<p class="hint">${esc(x.cue)}</p>` : ""}<div class="acts"><button class="pill" data-a="addSet" data-n="${n}">${icon("plus")}Série</button>${full ? `<button class="pill" data-a="addWarm" data-n="${n}">${icon("plus")}Échauffement</button>` : ""}${mt || !full ? "" : rb("machine", "gear", "Réglages de la machine, " + x.name, `data-id="${e.id}"`)}</div></section>`;
}
function cardio(c, n) {
  const f = (k, l, v) =>
    `<div><label for="c${k}${n}">${l}</label><input id="c${k}${n}" data-i="cardio" data-n="${n}" data-f="${k}" inputmode="numeric" autocomplete="off" value="${v ?? ""}"></div>`;
  return `<section class="card cardio" data-key="c${n}"><div class="sh"><div><h2>Cardio</h2><p>${c.done ? `<em class="ok">${icon("check")}Fait</em>` : "Faible impact"}</p></div>${rb("cdel", "close", "Retirer le cardio", `data-n="${n}"`)}</div><div class="seg">${Object.entries(
    CARDIO,
  )
    .filter(([k]) => k === c.kind || canCardio(k, M.gym().gear))
    .map(([k, l]) => `<button data-a="cset" data-n="${n}" data-f="kind" data-v="${k}" aria-pressed="${c.kind === k}">${l}</button>`)
    .join("")}</div>${
    !S.settings.full || (c.kind === "velo" && c.watts)
      ? ""
      : `<div class="seg">${[
          ["leger", "Léger"],
          ["modere", "Modéré"],
          ["intense", "Intense"],
        ]
          .map(
            ([k, l]) => `<button data-a="cset" data-n="${n}" data-f="effort" data-v="${k}" aria-pressed="${c.effort === k}">${l}</button>`,
          )
          .join("")}</div>`
  }<div class="grid3">${f("min", "Minutes", c.min)}${S.settings.full ? `${c.kind === "velo" ? f("watts", "Watts", c.watts) : ""}${f("hr", "FC moyenne", c.hr)}` : ""}</div><button class="btn wide ${c.done ? "" : "main"}" data-a="cdone" data-n="${n}">${c.done ? "Modifier" : "Valider le cardio"}</button></section>`;
}
// ---------- Repos ----------
let ac = null,
  wl = null;
function beep() {
  if (!S.settings.sound || !ac) return;
  try {
    const t = ac.currentTime;
    [0, 0.22, 0.44].forEach((d, i) => {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.value = i === 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.35, t + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.17);
      o.connect(g).connect(ac.destination);
      o.start(t + d);
      o.stop(t + d + 0.18);
    });
  } catch {
    /* muet */
  }
}
const unlock = () => {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state !== "running") ac.resume();
  } catch {
    ac = null;
  }
};
// Batterie : l'écran n'est maintenu allumé que pendant le compte à rebours du repos
export async function wake() {
  const r = S.active && S.active.rest,
    need = !!r && r.end > Date.now() && S.settings.awake && !document.hidden && "wakeLock" in navigator;
  try {
    if (need && (!wl || wl.released)) {
      wl = {};
      wl = await navigator.wakeLock.request("screen");
    } else if (!need && wl && wl.release) {
      const w = wl;
      wl = null;
      await w.release();
    }
  } catch {
    wl = null;
  }
}
const txt = (el, t) => {
  if (el && el.textContent !== t) el.textContent = t;
};
let loop = null;
export function tick() {
  const a = S.active,
    box = $("#rest"),
    r = a && a.rest;
  clearTimeout(loop);
  wake();
  if (!a) {
    box.classList.remove("on");
    document.documentElement.classList.remove("resting");
    return;
  }
  if (r && r.end - Date.now() < -60000) {
    a.rest = null;
    saveKv("active");
    return tick();
  }
  if (r) {
    const l = r.end - Date.now();
    box.classList.add("on");
    document.documentElement.classList.add("resting");
    box.classList.toggle("over", l <= 0);
    txt($("#restT"), l > 0 ? clock(l + 999) : "Repos terminé");
    $("#restB").style.transform = `scaleX(${Math.max(0, Math.min(1, l / (r.total * 1000))).toFixed(3)})`; // un pas par seconde : pas d'animation continue, la batterie est épargnée
    if (l <= 0 && !r.rang) {
      r.rang = true;
      saveKv("active");
      if (l > -3000) beep();
    }
  } else {
    box.classList.remove("on");
    document.documentElement.classList.remove("resting");
  }
  txt($("#elapsed"), clock(Date.now() - a.start));
  if (!document.hidden) loop = setTimeout(tick, r ? Math.min(1000, ((((r.end - Date.now()) % 1000) + 1000) % 1000) + 5) : 1000);
}
const rest = (s) => {
  S.active.rest = { end: Date.now() + s * 1000, total: s, rang: false };
};

function picker(q = "") {
  const sw = U.swap,
    cur = sw.m === "swap" ? EX[(sw.prog ? progDay().items : S.active.exercises)[sw.n].id] : null,
    pains = S.active ? S.active.check.pains : [],
    nq = q
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const row = (x) => {
    const bad = x.j.filter((j) => pains.includes(j));
    return `<button class="row" data-a="choose" data-id="${x.id}"><span><b>${esc(x.name)}</b><small>${EQUIP[x.eq]}, ${MUSCLES[x.muscle].toLowerCase()}${bad.length ? `, sollicite : ${bad.map((b) => JOINTS[b].toLowerCase()).join(", ")}` : ""}</small></span></button>`;
  };
  const ord = (a, b) => a.j.filter((j) => pains.includes(j)).length - b.j.filter((j) => pains.includes(j)).length;
  let h = "";
  const L = U.all ? EXERCISES : EXERCISES.filter((x) => M.usable(x.id));
  if (nq) {
    const r = L.filter((x) =>
      (x.name + " " + MUSCLES[x.muscle])
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .includes(nq),
    );
    h = r.length ? r.map(row).join("") : `<p class="hint">Aucun exercice trouvé.</p>`;
  } else if (cur) {
    const same = L.filter((x) => x.m === cur.m && x.id !== cur.id).sort(ord),
      mus = L.filter((x) => x.m !== cur.m && x.muscle === cur.muscle).sort(ord);
    h =
      (same.length ? `<h3>Même mouvement</h3>${same.map(row).join("")}` : "") +
      (mus.length ? `<h3>Même muscle</h3>${mus.map(row).join("")}` : "");
  } else
    h = Object.entries(MUSCLES)
      .map(
        ([k, l]) =>
          `<h3>${l}</h3>${L.filter((x) => x.muscle === k)
            .map(row)
            .join("")}`,
      )
      .join("");
  $("#exhits").innerHTML =
    h + (U.all ? "" : `<button class="btn wide" data-a="allEx">Voir aussi ce qui manque à ${esc(M.gym().name)}</button>`);
}
const progDay = () => S.program.find((d) => d.id === U.edit);
// Programme débutant : 3 séances du corps entier sur machines guidées
export async function setPreset(v) {
  S.settings.level = v;
  S.settings.perWeek = v ? 3 : 4;
  S.program = adaptProgram(structuredClone(v ? BEGINNER_PROGRAM : DEFAULT_PROGRAM), M.gym().gear).program;
  await saveKv("settings");
  await saveKv("program");
}
// Programme sur mesure : quelques choix, l'app compose les séances avec le matériel de la salle
function genSheet() {
  const g = U.gen,
    b = (k, v, l, on) => `<button type="button" data-a="genSet" data-k="${k}" data-v="${v}" aria-pressed="${on}">${l}</button>`,
    prev = P.makeProgram({ ...g, gear: M.gym().gear });
  sheet(
    "Programme sur mesure",
    `<h3>Séances par semaine</h3><div class="seg">${[2, 3, 4, 5].map((n) => b("days", n, n, g.days === n)).join("")}</div><h3>Durée d'une séance</h3><div class="seg">${[30, 45, 60, 90].map((n) => b("minutes", n, n + " min", g.minutes === n)).join("")}</div><p class="hint">Cardio compris : ${g.minutes >= 60 ? 20 : g.minutes >= 45 ? 15 : 0} min de vélo ou d'elliptique en fin de séance.</p><h3>Niveau</h3><div class="seg">${b("level", "debut", "Je débute", g.level === "debut")}${b("level", "", "J'ai l'habitude", g.level !== "debut")}</div><h3>À ménager</h3><div class="chips">${Object.entries(
      JOINTS,
    )
      .map(([k, l]) => b("avoid", k, l, g.avoid.includes(k)).replace("<button", '<button class="pill"'))
      .join("")}</div><p class="hint">Les exercices qui sollicitent ces zones sont écartés. Matériel : ${esc(M.gym().name)}.</p>
  <h3>Aperçu</h3>${prev.map((d) => `<div class="det"><b>${esc(d.name)}</b><small>${d.items.map((i) => `${esc(M.nameOf(i.id))} ${i.sets}×`).join(", ")}${d.cardio ? `, ${CARDIO[d.cardio.kind].toLowerCase()} ${d.cardio.min} min` : ""}</small></div>`).join("")}<button class="btn main wide" data-a="genMake">Remplacer mon programme</button>`,
    { tall: true },
  );
}
function editProg() {
  const d = progDay();
  if (!d)
    return sheet(
      "Programme",
      `<div class="seg"><button data-a="progPreset" data-v="debut" aria-pressed="${S.settings.level === "debut"}">Débutant, 3 jours</button><button data-a="progPreset" data-v="" aria-pressed="${S.settings.level !== "debut"}">Haut et bas, 4 à 5 jours</button></div><button class="btn main wide" data-a="genOpen">Créer un programme sur mesure</button><p class="hint">Changer de programme remplace tes modifications. Les charges déjà faites sont gardées.</p>` +
        S.program
          .map(
            (x) =>
              `<button class="row" data-a="progDay" data-id="${x.id}"><span><b>${esc(x.name)}</b><small>${x.items.length} exercices</small></span>${icon("right")}</button>`,
          )
          .join("") +
        `<button class="btn wide" data-a="progAdd">${icon("plus")}Ajouter un jour</button>`,
      { tall: true },
    );
  sheet(
    d.name,
    `<label for="pn">Nom</label><input id="pn" data-i="progName" autocomplete="off" value="${esc(d.name)}">${d.items
      .map(
        (i, n) =>
          `<div class="pe"><div class="sh"><h3>${esc(M.nameOf(i.id))}</h3><button class="rb" data-a="progMove" data-n="${n}" data-d="-1" aria-label="Monter" ${n ? "" : "disabled"}>${icon("up")}</button><button class="rb" data-a="progMove" data-n="${n}" data-d="1" aria-label="Descendre" ${n < d.items.length - 1 ? "" : "disabled"}>${icon("down")}</button><button class="rb" data-a="progSwap" data-n="${n}" aria-label="Remplacer">${icon("swap")}</button><button class="rb" data-a="progDel" data-n="${n}" aria-label="Retirer">${icon("trash")}</button></div><div class="grid4">${[
            ["sets", "Séries"],
            ["min", "Reps min"],
            ["max", "Reps max"],
            ["rest", "Repos (s)"],
          ]
            .map(
              ([f, l]) =>
                `<div><label for="p${f}${n}">${l}</label><input id="p${f}${n}" data-i="prog" data-n="${n}" data-f="${f}" inputmode="decimal" autocomplete="off" value="${String(i[f]).replace(".", ",")}"></div>`,
            )
            .join("")}</div></div>`,
      )
      .join(
        "",
      )}<button class="btn wide" data-a="progSwap" data-n="-1">${icon("plus")}Ajouter un exercice</button><label for="pc">Cardio de fin</label><select id="pc" data-i="progCardio"><option value="">Aucun</option>${Object.entries(
      CARDIO,
    )
      .map(([k, l]) => `<option value="${k}" ${d.cardio && d.cardio.kind === k ? "selected" : ""}>${l}</option>`)
      .join(
        "",
      )}</select>${d.cardio ? `<label for="pcm">Durée (min)</label><input id="pcm" data-i="progCardioMin" inputmode="numeric" value="${d.cardio.min}">` : ""}<div class="two"><button class="btn danger" data-a="progRm" ${S.program.length > 1 ? "" : "disabled"}>Supprimer ce jour</button><button class="btn main" data-a="closeSheet">Terminé</button></div>`,
    { tall: true },
  );
}
function summary(s, fresh, before) {
  const prs = s.prs || [];
  sheet(
    s.name,
    `${fresh && S.settings.game ? party(before) : ""}<dl class="stats"><div><dt>⏱️ Durée</dt><dd>${s.min} min</dd></div><div><dt>🏋️ Charge soulevée</dt><dd>${fmt(M.lifted(s))} kg</dd></div><div><dt>🔁 Séries</dt><dd>${s.exercises.reduce((a, e) => a + e.sets.filter((q) => q.type !== "W").length, 0)}</dd></div><div><dt>🔥 Dépense estimée ${info("burn")}</dt><dd>${fmt(s.kcal)} kcal</dd></div></dl>${prs.length ? `<h3>🏆 Records</h3>${prs.map((p) => `<p class="hint ok">${esc(M.nameOf(p.id))} : ${fmt(p.v, 1)} kg de 1RM estimé</p>`).join("")}` : ""}<h3>Détail</h3>${s.exercises.map((e) => `<div class="det"><b>${esc(M.nameOf(e.id))}</b><small>${e.sets.map((q) => kgTxt(q) + (q.type === "W" ? " (éch.)" : q.type === "D" ? " (dég.)" : "") + (q.rir !== null ? ` RIR ${q.rir}` : "")).join(", ")}</small></div>`).join("")}${s.cardio.map((c) => `<div class="det"><b>${CARDIO[c.kind]}</b><small>${c.min} min${c.watts ? `, ${c.watts} W` : ""}${c.hr ? `, ${c.hr} bpm` : ""}</small></div>`).join("")}${fresh ? "" : `<button class="btn wide danger" data-a="askDelSession" data-id="${s.id}">Supprimer la séance</button>`}`,
  );
}
export const actions = {
  prep: (x) => {
    U.energy = null;
    U.sleep = "";
    U.pains = [];
    prep(x.id);
    return false;
  },
  chkShort: (x) => {
    U.short = !!x.v;
    prep();
    return false;
  },
  chk: (x) => {
    if (x.k === "energy") U.energy = U.energy === +x.v ? null : +x.v;
    else U.pains = U.pains.includes(x.v) ? U.pains.filter((p) => p !== x.v) : [...U.pains, x.v];
    prep();
    return false;
  },
  startSession: async () => {
    const d = S.program.find((x) => x.id === U.day),
      back = P.repriseFrom(M.sessions(), M.today()),
      b = build(d, { short: U.short, back });
    S.active = {
      id: uid(),
      backFrom: back,
      gym: M.gym().id,
      dayId: d.id,
      name: d.name + (U.short ? " (courte)" : ""),
      date: M.today(),
      start: Date.now(),
      check: { energy: U.energy, sleep: E.parseNum(U.sleep), pains: U.pains },
      exercises: b.items,
      cardio: b.cardio,
      rest: null,
    };
    U.open = null;
    U.short = false;
    unlock();
    await save();
    closeSheet();
    window.scrollTo(0, 0);
    wake();
  },
  tick: async (x) => {
    const e = S.active.exercises[+x.n],
      s = e.sets[+x.k];
    unlock();
    if (s.done) {
      s.done = false;
      await save();
      return;
    }
    if (!(s.reps > 0)) {
      toast("Indique le nombre de répétitions");
      return false;
    }
    if (s.kg === null && !EX[e.id].free) {
      toast("Indique la charge");
      return false;
    }
    s.done = true;
    const nx = e.sets[+x.k + 1];
    if (!(nx && nx.type === "D")) rest(s.type === "W" ? 60 : e.rest);
    if (nx && !nx.done && nx.kg === null && s.type === "N" && nx.type === "N") nx.kg = s.kg;
    if (!S.settings.full && e.sets.every((q) => q.done)) {
      U.open = null;
      jump = true;
    }
    await save();
    tick();
  },
  openEx: (x) => {
    U.open = x.id;
    jump = true;
  },
  setType: async (x) => {
    const s = S.active.exercises[+x.n].sets[+x.k];
    s.type = { N: "W", W: "D", D: "N" }[s.type];
    await save();
    toast({ W: "Série d'échauffement", N: "Série effective", D: "Série dégressive" }[s.type]);
  },
  addSet: async (x) => {
    const e = S.active.exercises[+x.n],
      l = e.sets[e.sets.length - 1];
    e.sets.push({ type: "N", kg: l ? l.kg : null, reps: l ? l.reps : e.min, rir: null, done: false, prev: null });
    await save();
  },
  addWarm: async (x) => {
    const e = S.active.exercises[+x.n],
      w = e.sets.filter((s) => s.type === "W").length,
      r = e.sets.find((s) => s.type === "N"),
      k = r && r.kg ? E.pickLoad(M.loadsFor(e.id), r.kg * (w ? 0.7 : 0.5), 0) : null;
    e.sets.splice(w, 0, { type: "W", kg: k, reps: w ? 6 : 10, rir: null, done: false, prev: null });
    await save();
    if (x.c) closeSheet();
  },
  exMenu: (x) => {
    const e = S.active.exercises[+x.n],
      n = +x.n;
    sheet(
      M.nameOf(e.id),
      `${S.settings.full ? "" : `<button class="btn wide" data-a="pickEx" data-m="swap" data-n="${n}">${icon("swap")}Remplacer l'exercice</button><button class="btn wide" data-a="addWarm" data-n="${n}" data-c="1">${icon("plus")}Ajouter un échauffement</button>`}<button class="btn wide" data-a="exMove" data-n="${n}" data-d="-1" ${n ? "" : "disabled"}>${icon("up")}Monter</button><button class="btn wide" data-a="exMove" data-n="${n}" data-d="1" ${n < S.active.exercises.length - 1 ? "" : "disabled"}>${icon("down")}Descendre</button><button class="btn wide" data-a="rmSet" data-n="${n}" ${e.sets.length > 1 ? "" : "disabled"}>Retirer la dernière série</button><button class="btn wide" data-a="machine" data-id="${e.id}">${icon("gear")}Réglages de la machine</button><button class="btn wide danger" data-a="rmEx" data-n="${n}">Retirer l'exercice</button>`,
    );
    return false;
  },
  exMove: async (x) => {
    const a = S.active.exercises,
      n = +x.n,
      d = n + +x.d;
    [a[n], a[d]] = [a[d], a[n]];
    await save();
    closeSheet();
  },
  rmSet: async (x) => {
    S.active.exercises[+x.n].sets.pop();
    await save();
    closeSheet();
  },
  rmEx: async (x) => {
    S.active.exercises.splice(+x.n, 1);
    await save();
    closeSheet();
  },
  pickEx: (x) => {
    U.all = false;
    U.swap = { m: x.m, n: +x.n };
    sheet(
      x.m === "swap" ? "Remplacer" : "Ajouter un exercice",
      `<div class="search"><input data-i="exq" type="search" placeholder="Nom ou muscle" aria-label="Chercher un exercice" autocomplete="off"></div><div id="exhits"></div>`,
      { tall: true },
    );
    picker();
    return false;
  },
  allEx: () => {
    U.all = true;
    picker($("#sheet .search input").value.trim());
    return false;
  },
  choose: async (x) => {
    const { m, n, prog } = U.swap,
      it = newItem(x.id);
    if (prog) {
      const a = progDay().items;
      if (m === "swap") {
        it.sets = a[n].sets;
        a[n] = it;
      } else a.push(it);
      await saveKv("program");
      editProg();
      return false;
    }
    const a = S.active.exercises;
    if (m === "swap") {
      const old = a[n],
        kept = old.sets.filter((s) => s.done);
      it.sets = Math.max(1, old.sets.length - kept.length);
      if (kept.length) {
        old.sets = kept;
        a.splice(n + 1, 0, buildEx(it));
      } else a[n] = buildEx(it);
    } else a.push(buildEx(it));
    await save();
    closeSheet();
  },
  addCardio: async () => {
    S.active.cardio.push({ kind: "velo", min: 20, effort: "modere", watts: null, hr: null, done: false });
    await save();
  },
  cdel: async (x) => {
    S.active.cardio.splice(+x.n, 1);
    await save();
  },
  cset: async (x) => {
    S.active.cardio[+x.n][x.f] = x.v;
    await save();
  },
  cdone: async (x) => {
    const c = S.active.cardio[+x.n];
    if (!c.done && !(c.min > 0)) {
      toast("Indique la durée du cardio");
      return false;
    }
    c.done = !c.done;
    await save();
  },
  restAdd: async (x) => {
    const r = S.active.rest;
    if (r) {
      r.end = Math.max(Date.now(), r.end) + +x.n * 1000;
      r.total = Math.max(r.total, (r.end - Date.now()) / 1000);
      r.rang = false;
      await save();
      tick();
    }
    return false;
  },
  restSkip: async () => {
    S.active.rest = null;
    await save();
    tick();
    return false;
  },
  finish: () => {
    const a = S.active,
      d = a.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0),
      l = a.exercises.reduce((n, e) => n + e.sets.length, 0) - d,
      c = a.cardio.filter((q) => q.done).length;
    if (!d && !c) {
      toast("Valide au moins une série ou le cardio");
      return false;
    }
    const m = Math.max(1, Math.round((Date.now() - a.start) / 60000));
    sheet(
      "Terminer la séance",
      `${l ? `<p>${l} série${l > 1 ? "s" : ""} non validée${l > 1 ? "s" : ""} : elle${l > 1 ? "s" : ""} ne ser${l > 1 ? "ont" : "a"} pas enregistrée${l > 1 ? "s" : ""}.</p>` : ""}<form data-f="finish"><label for="dur">Durée (minutes)</label><input id="dur" inputmode="numeric" value="${m}"><button class="btn main wide">Enregistrer la séance</button></form>`,
    );
    return false;
  },
  askDrop: () => {
    confirmSheet("Abandonner la séance ?", "Les séries validées seront perdues.", "Abandonner", "drop");
    return false;
  },
  drop: async () => {
    S.active = null;
    await save();
    closeSheet();
    tick();
    wake();
  },
  seeSession: (x) => {
    summary(S.sessions[x.id]);
    return false;
  },
  askDelSession: (x) => {
    confirmSheet(
      "Supprimer la séance ?",
      "Elle disparaîtra de l'historique et des records.",
      "Supprimer",
      "delSession",
      `data-id="${x.id}"`,
    );
    return false;
  },
  delSession: async (x) => {
    await del("sessions", x.id);
    closeSheet();
  },
  seeEx: (x) => {
    const r = M.records(x.id),
      h = M.sessions()
        .filter((s) => s.exercises.some((e) => e.id === x.id))
        .slice(0, 6),
      e = EX[x.id];
    sheet(
      e.name,
      `<p class="hint">${MUSCLES[e.muscle]}${e.also.length ? `, secondaire : ${e.also.map((m) => MUSCLES[m].toLowerCase()).join(", ")}` : ""}. ${EQUIP[e.eq]}.</p>${guide(x.id)}${e.eq === "corps" ? "" : `<button class="btn wide" data-a="machine" data-id="${x.id}">${icon("gear")}Réglages et charges disponibles</button>`}${e.cue ? `<p class="hint">${esc(e.cue)}</p>` : ""}${r.e1 ? `<dl class="stats"><div><dt>1RM estimé ${info("e1rm")}</dt><dd>${fmt(r.e1.v, 1)} kg</dd></div><div><dt>Charge maximale</dt><dd>${r.kg ? `${fmt(r.kg.v, 2)} kg × ${r.kg.reps}` : "–"}</dd></div></dl>` : ""}<h3>Dernières séances</h3>${
        h.length
          ? h
              .map(
                (s) =>
                  `<div class="det"><b>${dateFr(s.start, { day: "numeric", month: "short" })}</b><small>${s.exercises
                    .filter((q) => q.id === x.id)
                    .flatMap((q) => q.sets)
                    .map(kgTxt)
                    .join(", ")}</small></div>`,
              )
              .join("")
          : `<p class="hint">Pas encore fait.</p>`
      }`,
    );
    return false;
  },
  lib: () => {
    const g = M.gym().gear;
    sheet(
      "Tous les exercices",
      `<p class="hint">Touche un exercice pour voir le geste. Ceux qui demandent du matériel absent de ${esc(M.gym().name)} sont grisés. Pour en ajouter à une séance : Programme, Modifier.</p>${Object.entries(
        MUSCLES,
      )
        .map(([m, l]) => {
          const xs = EXERCISES.filter((e) => e.muscle === m);
          return xs.length
            ? `<h3>${l}, ${xs.length}</h3>${xs.map((e) => `<button class="row lib ${canDo(e.id, g) ? "" : "off"}" data-a="seeEx" data-id="${e.id}"><img class="th" src="img/ex/${PIC[e.id][0]}-2.webp" width="380" height="300" alt="" loading="lazy" decoding="async"><span><b>${esc(e.name)}</b><small>${EQUIP[e.eq] || e.eq}</small></span></button>`).join("")}`
            : "";
        })
        .join("")}`,
      { tall: true },
    );
    return false;
  },
  prog: () => {
    U.edit = null;
    editProg();
    return false;
  },
  genOpen: () => {
    U.gen = U.gen || { days: S.settings.perWeek, minutes: 60, level: S.settings.level || "", avoid: [] };
    genSheet();
    return false;
  },
  genSet: (x) => {
    const g = U.gen;
    if (x.k === "avoid") g.avoid = g.avoid.includes(x.v) ? g.avoid.filter((j) => j !== x.v) : [...g.avoid, x.v];
    else g[x.k] = x.k === "level" ? x.v : +x.v;
    genSheet();
    return false;
  },
  genMake: async () => {
    const g = U.gen;
    S.program = P.makeProgram({ ...g, gear: M.gym().gear });
    S.settings.perWeek = g.days;
    S.settings.level = g.level;
    await saveKv("program");
    await saveKv("settings");
    U.edit = null;
    editProg();
    toast("Programme créé");
    return false;
  },
  progPreset: async (x) => {
    if ((S.settings.level || "") === x.v) return false;
    await setPreset(x.v);
    editProg();
    toast(x.v ? "Programme débutant" : "Programme haut et bas");
    return false;
  },
  progDay: (x) => {
    U.edit = x.id;
    editProg();
    return false;
  },
  progAdd: async () => {
    const d = { id: uid(), name: "Nouveau jour", items: [], cardio: null };
    S.program.push(d);
    U.edit = d.id;
    await saveKv("program");
    editProg();
    return false;
  },
  progMove: async (x) => {
    const a = progDay().items,
      n = +x.n,
      d = n + +x.d;
    [a[n], a[d]] = [a[d], a[n]];
    await saveKv("program");
    editProg();
    return false;
  },
  progDel: async (x) => {
    progDay().items.splice(+x.n, 1);
    await saveKv("program");
    editProg();
    return false;
  },
  progRm: async () => {
    S.program = S.program.filter((d) => d.id !== U.edit);
    U.edit = null;
    await saveKv("program");
    editProg();
    return false;
  },
  progSwap: (x) => {
    U.all = false;
    U.swap = { m: +x.n < 0 ? "add" : "swap", n: +x.n, prog: true };
    sheet(
      +x.n < 0 ? "Ajouter un exercice" : "Remplacer",
      `<div class="search"><input data-i="exq" type="search" placeholder="Nom ou muscle" aria-label="Chercher un exercice" autocomplete="off"></div><div id="exhits"></div>`,
      { tall: true },
    );
    picker();
    return false;
  },
};
export const forms = {
  finish: async () => {
    const a = S.active,
      min = E.parseNum($("#dur").value);
    if (!min || min < 1 || min > 600) {
      toast("Indique une durée entre 1 et 600 minutes");
      return false;
    }
    const ex = a.exercises
        .map((e) => ({
          id: e.id,
          sets: e.sets.filter((s) => s.done).map(({ type, kg, reps, rir }) => ({ type, kg: kg || 0, reps, rir, done: true })),
        }))
        .filter((e) => e.sets.length),
      s = {
        id: a.id,
        gym: a.gym,
        dayId: a.dayId,
        name: a.name,
        date: a.date,
        start: a.start,
        ...(a.backFrom ? { backFrom: a.backFrom } : {}),
        min: Math.round(min),
        check: a.check,
        exercises: ex,
        cardio: a.cardio.filter((c) => c.done),
      };
    s.kcal = M.sessionKcal(s, s.min);
    s.prs = ex
      .map((e) => {
        const v = EX[e.id].assist ? null : E.bestE1rm(e.sets, S.settings.formula),
          r = M.records(e.id).e1;
        return v && r && v > r.v + 0.01 ? { id: e.id, v } : null;
      })
      .filter(Boolean);
    const before = M.score().points;
    if (!(await finishSession(s))) toast("Enregistrement impossible sur ce téléphone");
    tick();
    wake();
    closeSheet();
    summary(s, true, before);
  },
};
export const inputs = {
  set: (el, x) => {
    const e = S.active.exercises[+x.n],
      s = e.sets[+x.k],
      v = E.parseNum(el.value);
    s[x.f] = x.f === "kg" ? (v !== null && v >= 0 ? v : null) : v === null || v < 0 ? null : Math.round(v);
    if (x.f === "kg")
      for (let k = +x.k + 1; k < e.sets.length; k++)
        if (!e.sets[k].done && e.sets[k].type === s.type) {
          e.sets[k].kg = s.kg;
          const i = document.querySelector(`input[data-n="${x.n}"][data-k="${k}"][data-f="kg"]`);
          if (i) i.value = el.value;
        }
    saveSoon("active");
  },
  cardio: (el, x) => {
    S.active.cardio[+x.n][x.f] = E.parseNum(el.value);
    saveSoon("active");
  },
  sleep: (el) => {
    U.sleep = el.value;
  },
  exq: (el) => picker(el.value.trim()),
  progName: (el) => {
    progDay().name = el.value.trim().slice(0, 30) || "Sans nom";
    saveKv("program");
  },
  prog: (el, x) => {
    const i = progDay().items[+x.n],
      v = E.parseNum(el.value),
      lim = { sets: [1, 10], min: [1, 50], max: [1, 50], rest: [0, 600] }[x.f];
    const ok = v !== null && v >= lim[0] && v <= lim[1];
    el.setAttribute("aria-invalid", !ok);
    if (ok) {
      i[x.f] = Math.round(v);
      if (i.min > i.max) {
        if (x.f === "min") i.max = i.min;
        else i.min = i.max;
      }
      saveKv("program");
    }
  },
  progCardio: (el) => {
    const d = progDay();
    d.cardio = el.value ? { kind: el.value, min: d.cardio ? d.cardio.min : 20 } : null;
    saveKv("program");
    editProg();
  },
  progCardioMin: (el) => {
    const v = E.parseNum(el.value);
    if (v > 0) {
      progDay().cardio.min = Math.round(v);
      saveKv("program");
    }
  },
};
