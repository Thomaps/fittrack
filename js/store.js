// Stockage local (IndexedDB). Tout est chargé en mémoire au démarrage, chaque changement est écrit aussitôt.
import { DEFAULT_PROGRAM, newGym } from "./catalog.js";

const LISTS = { weights: "date", measures: "date", days: "date", sessions: "id", foods: "id", favs: "id" };
export const DEFAULTS = {
  theme: "auto",
  deficitPct: 20,
  proteinPerFfm: 2.2,
  carbRest: 120,
  carbTrain: 170,
  auto: true,
  formula: "epley",
  water: 2000,
  coffeeMax: 2,
  coffeeHour: 16,
  windowOn: false,
  windowFrom: 12,
  windowTo: 20,
  extras: false,
  sound: true,
  awake: true,
  photoAI: true,
  photoVia: "claude",
  meals: 2,
  perWeek: 4,
  lastExport: null,
  gym: null,
  setup: null,
  full: false,
  guideOff: false,
  game: true,
};
export const S = {
  profile: null,
  settings: { ...DEFAULTS },
  program: null,
  gyms: [],
  access: null,
  rewards: null,
  members: null,
  admin: null,
  active: null,
  weights: {},
  measures: {},
  days: {},
  sessions: {},
  foods: {},
  favs: {},
};
export let volatile = false; // vrai si le navigateur refuse le stockage

// Change à chaque écriture : sert à savoir si un calcul en cache est encore bon
export let rev = 0;
let db = null;
const open = () =>
  new Promise((ok, ko) => {
    const r = indexedDB.open("fittrack", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("kv");
      for (const n of Object.keys(LISTS)) r.result.createObjectStore(n, { keyPath: LISTS[n] });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
    r.onblocked = () => ko(new Error("blocked"));
  });
const all = (st) =>
  new Promise((ok, ko) => {
    const r = db.transaction(st).objectStore(st).getAll();
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
const get = (k) =>
  new Promise((ok, ko) => {
    const r = db.transaction("kv").objectStore("kv").get(k);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });

let onFail = () => {};
export const onSaveError = (f) => {
  onFail = f;
};
function write(stores, fn) {
  rev++;
  if (!db) return Promise.resolve(false);
  return new Promise((ok) => {
    try {
      const t = db.transaction(stores, "readwrite");
      fn(t);
      t.oncomplete = () => ok(true);
      t.onerror = t.onabort = () => {
        onFail(t.error);
        ok(false);
      };
    } catch (e) {
      onFail(e);
      ok(false);
    }
  });
}

export async function load() {
  try {
    db = await open();
    db.onclose = () => {
      db = null;
      volatile = true;
    };
    const names = Object.keys(LISTS),
      keys = ["profile", "program", "active", "settings", "gyms", "access", "rewards", "members", "admin"];
    const [rows, kv] = await Promise.all([Promise.all(names.map(all)), Promise.all(keys.map(get))]);
    names.forEach((n, i) => {
      for (const x of rows[i]) S[n][x[LISTS[n]]] = x;
    });
    S.profile = kv[0] || null;
    S.program = kv[1] || null;
    S.active = kv[2] || null;
    S.settings = { ...DEFAULTS, ...(kv[3] || {}) };
    S.gyms = kv[4] || [];
    S.access = kv[5] || null;
    S.rewards = kv[6] || null;
    S.members = kv[7] || null;
    S.admin = kv[8] || null;
  } catch (e) {
    console.warn("Stockage indisponible", e);
    volatile = true;
  }
  S.rewards = { opened: [], skin: "emeraude", item: "", mine: [], ...(S.rewards || {}) };
  S.members = { last: 1, list: [], ...(S.members || {}) };
  if (!S.program) S.program = structuredClone(DEFAULT_PROGRAM);
  if (!S.gyms.length) S.gyms = [{ ...newGym("autre"), name: "Ma salle" }];
  if (!S.gyms.some((g) => g.id === S.settings.gym)) S.settings.gym = S.gyms[0].id;
  // Ancien format : un simple taux de masse grasse dans le profil
  if (S.profile && S.profile.fatPct) {
    S.profile.body = { device: { pct: S.profile.fatPct, kg: S.profile.startKg, date: null } };
  }
  if (S.profile) delete S.profile.fatPct;
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  } catch {
    /* sans effet */
  }
}
// clé/valeur : profile, settings, program, active
export const saveKv = (k) => write("kv", (t) => (S[k] === null ? t.objectStore("kv").delete(k) : t.objectStore("kv").put(S[k], k)));
// Pendant la frappe : une seule écriture après 250 ms de pause, forcée si l'app passe en arrière-plan
let later = null;
export function saveSoon(k) {
  rev++;
  clearTimeout(later);
  later = setTimeout(flush, 250);
  pending = k;
}
let pending = null;
export function flush() {
  clearTimeout(later);
  if (pending) {
    const k = pending;
    pending = null;
    return saveKv(k);
  }
}
export const put = (list, obj) => {
  S[list][obj[LISTS[list]]] = obj;
  return write(list, (t) => t.objectStore(list).put(obj));
};
export const del = (list, key) => {
  delete S[list][key];
  return write(list, (t) => t.objectStore(list).delete(key));
};
// Fin de séance : la séance est rangée et la séance en cours effacée dans la même transaction
export function finishSession(s) {
  S.sessions[s.id] = s;
  S.active = null;
  return write(["kv", "sessions"], (t) => {
    t.objectStore("sessions").put(s);
    t.objectStore("kv").delete("active");
  });
}

export const list = (n) => Object.values(S[n]);
export function day(date) {
  return S.days[date] || { date, meals: {}, water: 0, coffees: [], training: null };
}

export function exportData() {
  const o = {
    app: "fittrack",
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: S.profile,
    settings: S.settings,
    program: S.program,
    gyms: S.gyms,
    access: S.access,
    rewards: S.rewards,
    members: S.members,
    admin: S.admin,
    active: S.active,
  };
  if (S.access) o.owner = { prenom: S.access.prenom, nom: S.access.nom, code: S.access.code };
  for (const n of Object.keys(LISTS)) o[n] = list(n);
  return o;
}
export function checkImport(o) {
  if (!o || o.app !== "fittrack" || o.version !== 1) return "Ce fichier n'est pas une sauvegarde FitTrack.";
  for (const n of Object.keys(LISTS)) {
    if (!Array.isArray(o[n])) return `Sauvegarde incomplète (${n}).`;
    if (o[n].some((x) => !x || typeof x[LISTS[n]] !== "string")) return `Sauvegarde abîmée (${n}).`;
  }
  if (!o.profile || !Array.isArray(o.program)) return "Sauvegarde incomplète (profil ou programme).";
  return null;
}
export async function importData(o) {
  const ok = await write(["kv", ...Object.keys(LISTS)], (t) => {
    for (const n of Object.keys(LISTS)) {
      const st = t.objectStore(n);
      st.clear();
      o[n].forEach((x) => st.put(x));
    }
    const kv = t.objectStore("kv");
    kv.clear();
    for (const k of ["profile", "settings", "program", "gyms", "rewards", "members", "admin", "active"]) if (o[k]) kv.put(o[k], k);
    const acc = S.access || o.access;
    if (acc) kv.put(acc, "access"); // restaurer ne retire jamais un accès déjà obtenu
  });
  return ok;
}
// Copies automatiques sur le téléphone : une par jour au plus, les 3 dernières, écrites quand l'app passe en arrière-plan
const kvGet = (k) => (db ? get(k).catch(() => null) : Promise.resolve(null));
export const snaps = async () => (await kvGet("snaps")) || [];
export async function snapshot(today) {
  if (!S.profile || !db) return;
  const l = await snaps();
  if (l[0] && l[0].date === today) return;
  const v = [{ date: today, data: exportData() }, ...l].slice(0, 3);
  await write("kv", (t) => t.objectStore("kv").put(v, "snaps"));
}
// Rappel de sauvegarde : une fois par semaine, à partir d'une semaine d'utilisation
export const backupDue = () => {
  if (!S.profile || Date.now() - (S.settings.lastExport || 0) < 7 * 864e5) return false;
  const d = [...Object.keys(S.days), ...Object.values(S.sessions).map((s) => s.date)].sort()[0];
  return !!d && Date.now() - new Date(d + "T12:00").getTime() > 7 * 864e5;
};
// Transfert vers une nouvelle icône : toutes les données, compressées, dans le presse-papiers (environ 20 Ko pour un an)
const b64 = (u) => {
  let s = "";
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s);
};
export async function packData() {
  const z = new Blob([JSON.stringify(exportData())]).stream().pipeThrough(new CompressionStream("gzip"));
  return "FITDATA." + b64(new Uint8Array(await new Response(z).arrayBuffer()));
}
export async function unpackData(t) {
  const m = String(t || "")
    .replace(/\s+/g, "")
    .match(/FITDATA\.([A-Za-z0-9+/=]+)/);
  if (!m) return null;
  try {
    const u = Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0));
    return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
  } catch {
    return null;
  }
}
export const wipe = () =>
  write(["kv", ...Object.keys(LISTS)], (t) => {
    t.objectStore("kv").clear();
    for (const n of Object.keys(LISTS)) t.objectStore(n).clear();
  });
