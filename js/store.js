// Stockage local (IndexedDB). Tout est chargé en mémoire au démarrage, chaque changement est écrit aussitôt.
import { DEFAULT_PROGRAM } from "./catalog.js";

const LISTS = { weights: "date", measures: "date", days: "date", sessions: "id", foods: "id", favs: "id" };
export const DEFAULTS = {
  theme: "auto", deficitPct: 20, proteinPerFfm: 2.2, carbRest: 120, carbTrain: 170, auto: true, formula: "epley",
  water: 2000, coffeeMax: 2, coffeeHour: 16, windowOn: false, windowFrom: 12, windowTo: 20, extras: false, sound: true, perWeek: 4, lastExport: null,
};
export const S = { profile: null, settings: { ...DEFAULTS }, program: null, active: null, weights: {}, measures: {}, days: {}, sessions: {}, foods: {}, favs: {} };
export let volatile = false; // vrai si le navigateur refuse le stockage

let db = null;
const open = () => new Promise((ok, ko) => {
  const r = indexedDB.open("fittrack", 1);
  r.onupgradeneeded = () => { r.result.createObjectStore("kv"); for (const n of Object.keys(LISTS)) r.result.createObjectStore(n, { keyPath: LISTS[n] }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error("blocked"));
});
const all = (st) => new Promise((ok, ko) => { const r = db.transaction(st).objectStore(st).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const get = (k) => new Promise((ok, ko) => { const r = db.transaction("kv").objectStore("kv").get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });

let onFail = () => {};
export const onSaveError = (f) => { onFail = f; };
function write(stores, fn) {
  if (!db) return Promise.resolve(false);
  return new Promise((ok) => {
    try { const t = db.transaction(stores, "readwrite"); fn(t); t.oncomplete = () => ok(true); t.onerror = t.onabort = () => { onFail(t.error); ok(false); }; } catch (e) { onFail(e); ok(false); }
  });
}

export async function load() {
  try {
    db = await open();
    db.onclose = () => { db = null; volatile = true; };
    for (const n of Object.keys(LISTS)) for (const x of await all(n)) S[n][x[LISTS[n]]] = x;
    for (const k of ["profile", "program", "active"]) S[k] = (await get(k)) || null;
    S.settings = { ...DEFAULTS, ...((await get("settings")) || {}) };
  } catch (e) { console.warn("Stockage indisponible", e); volatile = true; }
  if (!S.program) S.program = structuredClone(DEFAULT_PROGRAM);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* sans effet */ }
}
// clé/valeur : profile, settings, program, active
export const saveKv = (k) => write("kv", (t) => (S[k] === null ? t.objectStore("kv").delete(k) : t.objectStore("kv").put(S[k], k)));
export const put = (list, obj) => { S[list][obj[LISTS[list]]] = obj; return write(list, (t) => t.objectStore(list).put(obj)); };
export const del = (list, key) => { delete S[list][key]; return write(list, (t) => t.objectStore(list).delete(key)); };
// Fin de séance : la séance est rangée et la séance en cours effacée dans la même transaction
export function finishSession(s) {
  S.sessions[s.id] = s; S.active = null;
  return write(["kv", "sessions"], (t) => { t.objectStore("sessions").put(s); t.objectStore("kv").delete("active"); });
}

export const list = (n) => Object.values(S[n]);
export function day(date) { return S.days[date] || { date, meals: { r1: [], r2: [], ex: [] }, water: 0, coffees: [], training: null }; }

export function exportData() {
  const o = { app: "fittrack", version: 1, exportedAt: new Date().toISOString(), profile: S.profile, settings: S.settings, program: S.program, active: S.active };
  for (const n of Object.keys(LISTS)) o[n] = list(n); return o;
}
export function checkImport(o) {
  if (!o || o.app !== "fittrack" || o.version !== 1) return "Ce fichier n'est pas une sauvegarde FitTrack.";
  for (const n of Object.keys(LISTS)) { if (!Array.isArray(o[n])) return `Sauvegarde incomplète (${n}).`; if (o[n].some((x) => !x || typeof x[LISTS[n]] !== "string")) return `Sauvegarde abîmée (${n}).`; }
  if (!o.profile || !Array.isArray(o.program)) return "Sauvegarde incomplète (profil ou programme)."; return null;
}
export async function importData(o) {
  const ok = await write(["kv", ...Object.keys(LISTS)], (t) => {
    for (const n of Object.keys(LISTS)) { const st = t.objectStore(n); st.clear(); o[n].forEach((x) => st.put(x)); }
    const kv = t.objectStore("kv"); kv.clear();
    for (const k of ["profile", "settings", "program", "active"]) if (o[k]) kv.put(o[k], k);
  });
  return ok;
}
export const wipe = () => write(["kv", ...Object.keys(LISTS)], (t) => { t.objectStore("kv").clear(); for (const n of Object.keys(LISTS)) t.objectStore(n).clear(); });
