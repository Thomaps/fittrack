// Choix de la salle, réglages par machine et morphologie. Mêmes écrans à l'inscription et dans les réglages.
import * as E from "./engine.js";
import * as Ses from "./view-session.js";
import { S, saveKv } from "./store.js";
import * as M from "./model.js";
import { EX, GEAR, BRANDS, newGym } from "./catalog.js";
import { adaptProgram } from "./gym.js";
import { refresh } from "./view-session.js";
import { $, esc, fmt, intro, icon, rb, sheet, closeSheet, toast, confirmSheet, dateFr } from "./ui.js";
export const BODY_URL = "https://claude.ai/artifact/NSRkVxeqUwhR6e3KX4WGyY";
const dec = (v) => (v === null || v === undefined ? "" : String(v).replace(".", ","));
const fld = (id, l, v, ph = "", i = "") =>
  `<div><label for="${id}">${l}</label><input id="${id}" inputmode="decimal" autocomplete="off" ${i} value="${dec(v)}" placeholder="${ph}"></div>`;

// ---------- Salle ----------
let D = null,
  isNew = false; // salle en cours d'édition
const gearForm = () => `<label for="gn">Nom</label><input id="gn" data-i="gName" autocomplete="off" maxlength="30" value="${esc(D.name)}">
  <p class="hint">Chaque club est différent : touche ce qui manque ou ce qui existe dans le tien. Le programme s'adapte.</p>
  <div class="pick">${Object.entries(GEAR)
    .map(
      ([g, o]) =>
        `<h3>${g}</h3>${Object.entries(o)
          .map(
            ([k, l]) =>
              `<button type="button" class="pill" data-a="gGear" data-v="${k}" aria-pressed="${D.gear.includes(k)}">${l}</button>`,
          )
          .join("")}`,
    )
    .join("")}</div>
  ${D.gear.includes("halteres") ? `<h3>Haltères disponibles (kg)</h3><div class="grid3">${fld("gmin", "Du plus léger", D.db.min, "", 'data-i="gDb" data-k="min"')}${fld("gstep", "De combien en", D.db.step, "", 'data-i="gDb" data-k="step"')}${fld("gmax", "Au plus lourd", D.db.max, "", 'data-i="gDb" data-k="max"')}</div><p class="hint" id="dbp">${dbTxt()}</p>` : ""}`;
const gymForm =
  () => `<div class="pick">${BRANDS.map((b) => `<button type="button" class="pill" data-a="gBrand" data-v="${b.id}" aria-pressed="${D.brand === b.id}">${esc(b.name)}</button>`).join("")}</div>
  ${S.settings.setup ? `<h3>Ton niveau</h3><div class="seg"><button type="button" data-a="gLevel" data-v="debut" aria-pressed="${S.settings.level === "debut"}">Je débute</button><button type="button" data-a="gLevel" data-v="" aria-pressed="${S.settings.level !== "debut"}">J'ai l'habitude</button></div><p class="hint">${S.settings.level === "debut" ? "3 séances du corps entier, sur machines guidées." : "Haut et bas du corps en alternance, 4 à 5 séances."}</p><h3>Combien de séances par semaine ?</h3><div class="seg">${[2, 3, 4, 5].map((n) => `<button type="button" data-a="gWeek" data-v="${n}" aria-pressed="${S.settings.perWeek === n}">${n}</button>`).join("")}</div><details><summary>Préciser le matériel${icon("down")}</summary>${gearForm()}</details>` : gearForm()}
  <button type="button" class="btn main wide" data-a="gSave">${S.settings.setup ? "Continuer" : "Enregistrer"}</button>`;
const dbTxt = () =>
  "Proposés : " +
  E.loadsPreview(D.db, 6)
    .map((v) => fmt(v, 2))
    .join(", ") +
  "… jusqu'à " +
  fmt(D.db.max, 1) +
  " kg.";
const drawGym = () => {
  if (S.settings.setup) return;
  sheet(isNew ? "Nouvelle salle" : "Ma salle", gymForm(), { tall: true });
  return false;
};
const listGyms = () =>
  sheet(
    "Mes salles",
    `${S.gyms.map((g) => `<div class="opt" data-key="${g.id}"><button class="row" data-a="gUse" data-id="${g.id}" aria-pressed="${g.id === S.settings.gym}"><span><b>${esc(g.name)}</b><small>${g.gear.length} équipements, ${((n) => (n ? `${n} machine${n > 1 ? "s" : ""} réglée${n > 1 ? "s" : ""}` : "aucune machine réglée"))(Object.keys(g.machines).length)}</small></span>${g.id === S.settings.gym ? icon("check") : ""}</button>${rb("gEdit", "pen", "Modifier " + g.name, `data-id="${g.id}"`)}${S.gyms.length > 1 && g.id !== S.settings.gym ? rb("gAskDel", "trash", "Supprimer " + g.name, `data-id="${g.id}"`) : ""}</div>`).join("")}<button class="btn wide" data-a="gNew">${icon("plus")}Ajouter une salle</button><p class="hint">Les réglages des machines sont propres à chaque salle. Changer de salle adapte ton programme, et le retour à la première le rétablit.</p>`,
  );
// Applique le matériel de la salle active au programme et montre ce qui change
async function apply(show) {
  const { program, changes } = adaptProgram(S.program, M.gym().gear);
  S.program = program;
  await saveKv("program");
  const seen = new Set(),
    c = changes.filter((x) => {
      const k = x.from + x.to;
      return x.from !== x.to && !seen.has(k) && seen.add(k);
    });
  if (show && c.length) {
    sheet(
      "Programme adapté",
      `<p class="hint">${esc(M.gym().name)}. Tu peux modifier ces choix dans le programme.</p>${c.map((x) => `<div class="det"><b>${x.to ? esc(EX[x.to].name) : "Pas d'équivalent"}</b><small>remplace ${esc(EX[x.from].name)}</small></div>`).join("")}<button class="btn main wide" data-a="closeSheet">Compris</button>`,
    );
    return true;
  }
}
async function saveGym() {
  D.name = D.name.trim() || "Ma salle";
  const i = S.gyms.findIndex((g) => g.id === D.id);
  if (i < 0) S.gyms.push(D);
  else S.gyms[i] = D;
  if (isNew || S.settings.setup) S.settings.gym = D.id;
  const ob = !!S.settings.setup;
  if (ob) {
    S.gyms = [D];
    S.settings.setup = "body";
  }
  await saveKv("gyms");
  await saveKv("settings");
  const act = D.id === S.settings.gym,
    shown = act && (await apply(!ob));
  if (act) refresh(Object.keys(EX));
  D = null;
  if (ob) {
    window.scrollTo(0, 0);
    return;
  }
  if (!shown) {
    closeSheet();
    toast("Salle enregistrée");
  }
}

// ---------- Machine ----------
let mid = null;
function machine(id) {
  mid = id;
  const x = EX[id],
    m = M.gym().machines[id] || {},
    d = M.loadsFor(id),
    n = x.free;
  sheet(
    x.name,
    `<form data-f="machine"><p class="hint">Enregistré pour ${esc(M.gym().name)}.</p><div class="grid2"><div><label for="ms">Siège ou cran</label><input id="ms" autocomplete="off" maxlength="12" value="${esc(m.seat || "")}" placeholder="4"></div><div><label for="mo">Prise, position</label><input id="mo" autocomplete="off" maxlength="60" value="${esc(m.note || "")}" placeholder="Prise large"></div></div>
  ${n ? "" : `<h3>Charges disponibles (kg)</h3><div class="grid3">${fld("m0", "Minimum", m.min, dec(d.min) || "5", 'data-i="mload"')}${fld("m1", "Palier", m.step, dec(d.step), 'data-i="mload"')}${fld("m2", "Maximum", m.max, dec(d.max) || "100", 'data-i="mload"')}</div><label for="ml2">Liste exacte, si les paliers sont irréguliers</label><input id="ml2" data-i="mload" autocomplete="off" inputmode="text" value="${esc((m.list || []).map(dec).join(" ; "))}" placeholder="7 ; 14 ; 20 ; 27,5"><p class="hint" id="mp"></p>`}<p class="err" id="me"></p><button class="btn main wide">Enregistrer</button></form>`,
  );
  if (!n) preview();
}
function readMachine() {
  const v = (i) => E.parseNum($("#" + i).value),
    l = E.parseLoads($("#ml2").value),
    o = { min: v("m0"), step: v("m1"), max: v("m2") };
  if (l.length) o.list = l;
  for (const k of ["min", "step", "max"]) if (o[k] === null) delete o[k];
  return o;
}
function preview() {
  const o = readMachine(),
    g = M.gym(),
    old = g.machines[mid];
  g.machines[mid] = o;
  const s = M.loadsFor(mid),
    p = E.loadsPreview(s);
  if (old) g.machines[mid] = old;
  else delete g.machines[mid];
  $("#mp").textContent =
    s.min === undefined && !s.list
      ? `Sans minimum, l'app ajoute ${fmt(s.step, 2)} kg à chaque progression.`
      : "Charges proposées : " + p.map((v) => fmt(v, 2)).join(", ") + (p.length >= 8 ? "…" : "") + ".";
}

// ---------- Morphologie ----------
const SHAPE = { abdominale: "plutôt sur le ventre", hanches: "plutôt sur les hanches et les cuisses", equilibree: "équilibrée" };
const when = (b) => (b.date ? dateFr(E.keyTime(b.date), { day: "numeric", month: "long" }) : "date inconnue");
// Une mesure vieillit : à refaire après 8 semaines ou 5 kg d'écart
const stale = (b) => b.date && (E.daysBetween(b.date, M.today()) > 56 || Math.abs(M.currentKg() - b.kg) > 5);
export const bodyLine = () => {
  const b = S.profile.body || {},
    n = [b.device && "appareil", b.tape && "mètre ruban", b.photo && "photo"].filter(Boolean);
  return `Masse maigre estimée : ${fmt(E.leanMass(M.person()), 1)} kg${n.length ? `, d'après ${n.join(" et ")}` : ", par formule seulement"}.${Object.values(b).some((x) => x && stale(x)) ? " Une mesure est à refaire." : ""}`;
};
const resu = (b, k, t) =>
  `<div class="res"><span>${t}</span><small>${when(b)}${stale(b) ? ", à refaire" : ""}</small></div><button type="button" class="pill undo" data-a="bDel" data-k="${k}">Retirer</button>`;
function bodyForm() {
  const b = S.profile.body || {},
    f = S.profile.sex === "F",
    t = b.tape || {};
  return `${S.settings.photoAI ? `<section class="card"><h2>Photo</h2><p class="hint">Claude estime ta masse grasse à l'œil, sur ton abonnement. C'est la méthode la moins précise : elle compte pour moitié. La photo part chez Claude pour l'analyse puis est effacée, FitTrack ne garde que le résultat. Porte une tenue de sport près du corps.</p>${b.photo ? resu(b.photo, "photo", `${fmt(b.photo.lo)} à ${fmt(b.photo.hi)} % de masse grasse`) + (SHAPE[b.photo.shape] ? `<p class="hint">Répartition ${SHAPE[b.photo.shape]}.${b.photo.shape === "abdominale" ? " Le tour de taille sera ton meilleur repère, à suivre dans Suivi." : ""}</p>` : "") : ""}<a class="btn wide" href="${BODY_URL}" target="_blank" rel="noopener">${icon("photo")}${b.photo ? "Refaire une photo" : "Prendre ma photo dans Claude"}</a><button type="button" class="btn main wide" data-a="bPaste">Coller le résultat</button><details><summary>Le bouton Coller ne marche pas</summary><textarea id="btxt" rows="3" aria-label="Résultat à coller"></textarea><button type="button" class="btn wide" data-a="bPasteTxt">Lire ce texte</button></details></section>` : ""}
  <section class="card"><h2>Mètre ruban</h2><p class="hint">${f ? "Taille au plus étroit, hanches au plus large" : "Taille au niveau du nombril"}, cou juste sous la pomme d'Adam, sans serrer.</p>${b.tape ? resu(b.tape, "tape", `${fmt(b.tape.pct, 1)} % de masse grasse`) : ""}<form data-f="tape"><div class="grid3">${fld("tn", "Cou (cm)", t.neck)}${fld("tw", "Taille (cm)", t.waist)}${f ? fld("th", "Hanches (cm)", t.hip) : ""}</div><button class="btn main wide">Calculer</button></form></section>
  <section class="card"><h2>Mesure d'appareil</h2><p class="hint">Scanner DEXA ou balance professionnelle. Elle remplace les autres estimations.</p>${b.device ? resu(b.device, "device", `${fmt(b.device.pct, 1)} % de masse grasse`) : ""}<form data-f="device"><label for="dp">Masse grasse (%)</label><input id="dp" inputmode="decimal" autocomplete="off" value="${b.device ? dec(b.device.pct) : ""}"><button class="btn wide">Enregistrer</button></form></section>`;
}
const drawBody = () => {
  if (S.settings.setup) return;
  sheet("Morphologie", `<p class="hint">${bodyLine()}</p>${bodyForm()}`, { side: true });
  return false;
};
const setBody = async (k, v) => {
  const b = { ...(S.profile.body || {}) };
  if (v) b[k] = { ...v, kg: E.round(M.currentKg(), 1), date: M.today() };
  else delete b[k];
  S.profile.body = b;
  await saveKv("profile");
  if (S.settings.setup) B = null;
  return drawBody();
};
// Mensurations estimées sur photo : fourchettes en cm, gardées à part, jamais mêlées au mètre ruban
const ZONES = { taille: "Tour de taille", poitrine: "Poitrine", bras: "Bras", cuisse: "Cuisse" };
export function parseMes(o) {
  const r = { conf: o.confiance === "moyenne" ? "moyenne" : "basse" };
  for (const k of Object.keys(ZONES)) {
    const v = Array.isArray(o[k]) ? o[k].map(Number) : [];
    if (v[0] >= 15 && v[1] <= 250 && v[0] <= v[1]) r[k] = [Math.round(v[0]), Math.round(v[1])];
  }
  if (!r.taille) throw new Error("Résultat incohérent. Refais l'analyse avec une photo plus nette.");
  return r;
}
export const mesLine = (m) =>
  Object.keys(ZONES)
    .filter((k) => m[k])
    .map((k) => `${ZONES[k].toLowerCase()} ${m[k][0]} à ${m[k][1]} cm`)
    .join(", ");
const json = (t) => {
  const s = String(t || ""),
    a = s.indexOf("{"),
    z = s.lastIndexOf("}");
  try {
    return JSON.parse(s.slice(a, z + 1));
  } catch {
    return null;
  }
};
export function parseBody(t) {
  const s = String(t || ""),
    a = s.indexOf("{"),
    z = s.lastIndexOf("}");
  let o = null;
  try {
    o = JSON.parse(s.slice(a, z + 1));
  } catch {
    /* géré dessous */
  }
  if (!o || !o.fittrack_corps) throw new Error("Aucun résultat trouvé. Copie-le depuis la page Scan corps.");
  let lo = Number(o.mg_min),
    hi = Number(o.mg_max);
  if (!(lo >= 3 && hi <= 70 && lo <= hi)) throw new Error("Résultat incohérent. Refais l'analyse avec une photo plus nette.");
  const mid = (lo + hi) / 2;
  if (hi - lo < 8) {
    lo = mid - 4;
    hi = mid + 4;
  } // jamais plus précis que ± 4 points
  return { pct: E.round(mid, 1), lo: E.round(lo), hi: E.round(hi), shape: SHAPE[o.repartition] ? o.repartition : null };
}
const paste = async (t) => {
  try {
    const o = json(t);
    if (o && o.fittrack_mesures) {
      S.profile.photoMes = { ...parseMes(o), date: M.today(), kg: E.round(M.currentKg(), 1) };
      await saveKv("profile");
      toast("Mensurations estimées gardées");
      return photoSheet();
    }
    const v = parseBody(t),
      r = await setBody("photo", v);
    toast("Estimation ajoutée");
    return S.settings.setup ? r : photoSheet();
  } catch (e) {
    toast(e.message);
    return false;
  }
};
// Espace « Analyse photo » des réglages : ce qui part, ce qui est gardé
export function photoSheet() {
  const b = (S.profile.body || {}).photo,
    m = S.profile.photoMes;
  sheet(
    "Analyse photo",
    `<section class="card"><p class="hint">Tu prends la photo dans la page Scan corps, ouverte dans Claude avec ton abonnement. Claude l'analyse, puis la page l'efface. FitTrack ne reçoit jamais la photo : il garde seulement le résultat écrit ci-dessous.</p><a class="btn main wide" href="${BODY_URL}" target="_blank" rel="noopener">${icon("photo")}Ouvrir Scan corps</a><button type="button" class="btn wide" data-a="bPaste">Coller le résultat</button><details><summary>Le bouton Coller ne marche pas</summary><textarea id="btxt" rows="3" aria-label="Résultat à coller"></textarea><button type="button" class="btn wide" data-a="bPasteTxt">Lire ce texte</button></details></section>
  <section class="card"><h2>Résultats gardés</h2>${b ? `<div class="row"><span><b>Morphologie, ${when(b)}</b><small>${fmt(b.lo)} à ${fmt(b.hi)} % de masse grasse${SHAPE[b.shape] ? `, répartition ${SHAPE[b.shape]}` : ""}. Sert à estimer ta masse maigre, pour moitié.</small></span>${rb("bDel", "trash", "Supprimer ce résultat", 'data-k="photo"')}</div>` : ""}${m ? `<div class="row"><span><b>Mensurations, ${when(m)}</b><small>${mesLine(m)}. Confiance ${m.conf}. Affiché dans Suivi, sans remplacer le mètre ruban.</small></span>${rb("mesDel", "trash", "Supprimer ce résultat")}</div>` : ""}${b || m ? "" : `<p class="hint">Aucun résultat pour l'instant.</p>`}</section>`,
    { tall: true },
  );
  return false;
}

let B = null;
export function step() {
  if (S.settings.setup === "gym") {
    if (!D) {
      D = newGym("basic-fit");
      isNew = true;
    }
    return `<div class="hello">${intro("Étape 2 sur 3", "Ta salle", "Ton programme s'adapte au matériel disponible.")}<section class="card">${gymForm()}</section></div>`;
  }
  const b = S.profile.body || {},
    g = M.goals(),
    has = Object.keys(b).length > 0,
    f = S.profile.sex === "F";
  const form =
    B === "photo"
      ? `<section class="card" data-key="bp"><h2>Ta photo</h2><ol class="steps"><li>Prends-la dans Claude, en tenue de sport près du corps. Elle part chez Claude pour l'analyse.<a class="btn wide" href="${BODY_URL}" target="_blank" rel="noopener">${icon("photo")}Ouvrir Scan corps</a></li><li>Touche Copier pour FitTrack, puis reviens ici.<button type="button" class="btn main wide" data-a="bPaste">Coller le résultat</button></li></ol><details><summary>Le bouton Coller ne marche pas${icon("down")}</summary><textarea id="btxt" rows="3" aria-label="Résultat à coller"></textarea><button type="button" class="btn wide" data-a="bPasteTxt">Lire ce texte</button></details></section>`
      : B === "tape"
        ? `<section class="card" data-key="bt"><h2>Tes mesures</h2><p class="hint">${f ? "Taille au plus étroit, hanches au plus large" : "Taille au niveau du nombril"}, cou juste sous la pomme d'Adam, sans serrer.</p><form data-f="tape"><div class="grid3">${fld("tn", "Cou (cm)", (b.tape || {}).neck)}${fld("tw", "Taille (cm)", (b.tape || {}).waist)}${f ? fld("th", "Hanches (cm)", (b.tape || {}).hip) : ""}</div><button class="btn main wide">Calculer</button></form></section>`
        : "";
  return `<div class="hello">${intro("Étape 3 sur 3", "Ta morphologie", "Facultatif, pour affiner tes objectifs.", "happy")}
  <div class="choice">${S.settings.photoAI ? `<button class="card" data-a="bPick" data-v="photo" aria-pressed="${B === "photo"}">${icon("photo")}<b>Une photo</b><small>${b.photo ? `${fmt(b.photo.lo)} à ${fmt(b.photo.hi)} % de masse grasse` : "Estimation à l'œil, avec Claude"}</small></button>` : ""}<button class="card" data-a="bPick" data-v="tape" aria-pressed="${B === "tape"}">${icon("scale")}<b>Un mètre ruban</b><small>${b.tape ? `${fmt(b.tape.pct, 1)} % de masse grasse` : "Plus précis, 1 minute"}</small></button></div>${form}
  <section class="card" data-key="obj"><p class="lead">Ton objectif par jour</p><p class="num">${fmt(g.kcal)}<small> kcal</small></p><p class="num2">${fmt(g.protein)} g de protéines</p><p class="hint">L'app l'ajuste à ta dépense réelle après environ 3 semaines.</p><button class="btn main wide" data-a="setupEnd">${has ? "C'est parti" : "Passer et commencer"}</button></section></div>`;
}
export const actions = {
  gyms: () => {
    listGyms();
    return false;
  },
  gNew: () => {
    D = newGym("autre");
    isNew = true;
    return drawGym();
  },
  gEdit: (x) => {
    D = structuredClone(S.gyms.find((g) => g.id === x.id));
    isNew = false;
    return drawGym();
  },
  gUse: async (x) => {
    if (x.id === S.settings.gym) {
      closeSheet();
      return;
    }
    S.settings.gym = x.id;
    await saveKv("settings");
    if (!(await apply(true))) {
      closeSheet();
      toast("Salle active : " + M.gym().name);
    }
  },
  gAskDel: (x) => {
    const g = S.gyms.find((q) => q.id === x.id);
    confirmSheet(
      `Supprimer ${g.name} ?`,
      "Ses réglages de machines seront effacés. Tes séances restent.",
      "Supprimer",
      "gDel",
      `data-id="${g.id}"`,
    );
    return false;
  },
  gDel: async (x) => {
    S.gyms = S.gyms.filter((g) => g.id !== x.id);
    await saveKv("gyms");
    listGyms();
  },
  gBrand: (x) => {
    const b = BRANDS.find((q) => q.id === x.v),
      old = BRANDS.find((q) => q.id === D.brand);
    if (!D.name.trim() || D.name === "Ma salle" || D.name === old.name) D.name = b.name;
    D.brand = b.id;
    D.gear = [...b.gear];
    return drawGym();
  },
  gLevel: async (x) => {
    await Ses.setPreset(x.v);
  },
  gWeek: async (x) => {
    S.settings.perWeek = +x.v;
    await saveKv("settings");
  },
  bPick: (x) => {
    B = B === x.v ? null : x.v;
  },
  gGear: (x) => {
    D.gear = D.gear.includes(x.v) ? D.gear.filter((g) => g !== x.v) : [...D.gear, x.v];
    return drawGym();
  },
  gSave: () => {
    if (!(D.db.step > 0 && D.db.min > 0 && D.db.max >= D.db.min)) {
      toast("Vérifie les haltères disponibles");
      return false;
    }
    return saveGym();
  },
  machine: (x) => {
    machine(x.id);
    return false;
  },
  photos: () => photoSheet(),
  mesDel: async () => {
    delete S.profile.photoMes;
    await saveKv("profile");
    return photoSheet();
  },
  body: () => drawBody(),
  bDel: async (x) => {
    await setBody(x.k, null);
    if (x.k === "photo" && $("#sheet").dataset.t === "Analyse photo") photoSheet();
    return false;
  },
  bPaste: async () => {
    let t;
    try {
      t = await navigator.clipboard.readText();
    } catch {
      toast("Collage refusé. Utilise le champ plus bas.");
      return false;
    }
    return paste(t);
  },
  bPasteTxt: () => paste($("#btxt").value),
  setupEnd: async () => {
    S.settings.setup = null;
    await saveKv("settings");
    window.scrollTo(0, 0);
  },
};
export const forms = {
  machine: async () => {
    const o = EX[mid].free ? {} : readMachine(),
      seat = $("#ms").value.trim(),
      note = $("#mo").value.trim();
    if ((o.step !== undefined && !(o.step > 0)) || (o.min !== undefined && o.min < 0) || (o.max !== undefined && o.max < (o.min ?? 0))) {
      $("#me").textContent = "Vérifie le minimum, le palier et le maximum.";
      return false;
    }
    if (seat) o.seat = seat;
    if (note) o.note = note;
    const g = M.gym();
    if (Object.keys(o).length) g.machines[mid] = o;
    else delete g.machines[mid];
    await saveKv("gyms");
    refresh([mid]);
    closeSheet();
    toast("Réglages enregistrés");
  },
  tape: async () => {
    const v = (i) => ($("#" + i) ? E.parseNum($("#" + i).value) : null),
      o = { neck: v("tn"), waist: v("tw"), hip: v("th") },
      f = S.profile.sex === "F";
    if (!(o.neck >= 25 && o.neck <= 70 && o.waist >= 50 && o.waist <= 250) || (f && !(o.hip >= 60 && o.hip <= 250))) {
      toast("Vérifie les mesures, en centimètres");
      return false;
    }
    const pct = E.tapeFat({ sex: S.profile.sex, cm: S.profile.cm, ...o });
    if (pct === null) {
      toast("Ces mesures donnent un résultat impossible. Reprends-les.");
      return false;
    }
    return setBody("tape", { pct: E.round(pct, 1), ...o });
  },
  device: () => {
    const v = E.parseNum($("#dp").value);
    if (!(v >= 4 && v <= 70)) {
      toast("Indique un taux entre 4 et 70 %");
      return false;
    }
    return setBody("device", { pct: v });
  },
};
export const inputs = {
  gName: (el) => {
    D.name = el.value;
  },
  gDb: (el, x) => {
    const v = E.parseNum(el.value);
    D.db[x.k] = v;
    if (D.db.step > 0 && D.db.min > 0 && D.db.max >= D.db.min) $("#dbp").textContent = dbTxt();
  },
  mload: () => preview(),
};
