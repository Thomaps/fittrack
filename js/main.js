import * as Store from "./store.js"; import * as Day from "./view-day.js"; import * as Ses from "./view-session.js"; import * as Trk from "./view-track.js"; import * as Set_ from "./view-settings.js"; import * as Setup from "./view-setup.js"; import * as Access from "./view-access.js"; import * as Goals from "./view-goals.js"; import { loadBase } from "./foods.js"; import { INFO } from "./info.js"; import { dayKey } from "./engine.js";
import { $, icon, sheet, closeSheet, onSheetClosed, dragToClose, mountCharts, toast } from "./ui.js"; import { morph } from "./morph.js";
const { S } = Store, views = { jour: Day, seance: Ses, suivi: Trk, objectifs: Goals }; let tab = "jour", known = dayKey();
const mods = [Day, Ses, Trk, Set_, Setup, Access, Goals], merge = (k) => Object.assign({}, ...mods.map((m) => m[k] || {}));
const actions = { ...merge("actions"), closeSheet: () => { closeSheet(); return false; }, info: (x) => { const [t, h] = INFO[x.k](); sheet(t, h); return false; }, tab: (x) => { if (tab === x.v) window.scrollTo({ top: 0, behavior: "smooth" }); tab = x.v; }, reload: () => { location.reload(); return false; } }, forms = merge("forms"), inputs = merge("inputs");
let queued = false, last = null; const pos = {};
// Plusieurs changements dans la même image ne donnent qu'un seul rendu
export function render() { if (queued) return; queued = true; requestAnimationFrame(paint); }
function paint() {
  queued = false; if (tab === "objectifs" && !S.settings.game) tab = "jour"; const ok = !Access.needAccess(), on = ok && !!S.profile && !S.settings.setup, main = $("#main"), id = on ? tab : "first" + ok + (S.profile ? S.settings.setup : ""); document.body.className = on ? "" : "first";
  const html = on ? views[tab].render() : Set_.onboarding();
  if (id !== last) { if (last) pos[last] = scrollY; main.innerHTML = html; main.classList.remove("in"); void main.offsetWidth; main.classList.add("in"); window.scrollTo(0, pos[id] || 0); last = id; } else morph(main, html);
  morph($("#nav"), [["jour", "Jour"], ["seance", "Séance"], ...(S.settings.game ? [["objectifs", "Objectifs"]] : []), ["suivi", "Suivi"]].map(([k, l]) => `<button data-a="tab" data-v="${k}" ${k === tab ? 'aria-current="page"' : ""}>${icon(k)}<span>${l}</span>${(k === "seance" && S.active) || (k === "objectifs" && on && Goals.gifts().length) ? "<i></i>" : ""}</button>`).join(""));
  if (on && views[tab].mounted) views[tab].mounted(); mountCharts(); Ses.tick();
}
const busy = new Set();
async function run(fn, el, key) { if (busy.has(key)) return; busy.add(key); try { const r = await fn(el.dataset, el); if (r !== false) render(); } catch (e) { console.error(e); toast("Action impossible : " + e.message); } finally { busy.delete(key); } }
document.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) { if (b.dataset.a === "info") e.preventDefault(); run(actions[b.dataset.a], b, b.dataset.a); } else if (e.target.id === "sheet") closeSheet(); });
document.addEventListener("submit", (e) => { e.preventDefault(); const f = e.target; run(forms[f.dataset.f], f, "f:" + f.dataset.f); });
document.addEventListener("input", (e) => { const n = e.target.dataset.i; if (n && inputs[n] && inputs[n](e.target, e.target.dataset) === true) render(); });
document.addEventListener("focusin", (e) => { if (e.target.matches('.set input, .unit input, .grid5 input')) setTimeout(() => e.target.select && e.target.select(), 0); });
$("#sheet").addEventListener("close", () => { if ($("#sheet").open) return; onSheetClosed(); render(); });
$("#file").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) Set_.readImport(f); });
document.addEventListener("visibilitychange", () => { if (document.hidden) { Store.flush(); Ses.tick(); return; } Ses.tick(); if (dayKey() !== known) { if (Day.V.date === known) Day.V.date = dayKey(); known = dayKey(); if (!$("#sheet").open) render(); } });
let rw = innerWidth; addEventListener("resize", () => { if (innerWidth !== rw) { rw = innerWidth; mountCharts(true); } }); addEventListener("pagehide", () => Store.flush()); dragToClose(); document.addEventListener("ft-render", render);
Store.onSaveError((e) => toast(e && e.name === "QuotaExceededError" ? "Stockage du téléphone plein : rien n'est enregistré" : "Enregistrement impossible. Ferme puis rouvre l'app."));
(async () => {
  await Store.load(); Set_.applyTheme(); Goals.applySkin(); if (S.active) tab = "seance"; render(); Access.verify(); if (Store.volatile) toast("Navigation privée : rien ne sera conservé");
  setTimeout(() => loadBase().catch(() => {}), 1200); const n = Object.keys(S.sessions).length + Object.keys(S.days).length; if (S.profile && n > 20 && Date.now() - (S.settings.lastExport || 0) > 7 * 864e5) toast(S.settings.lastExport ? "Dernière sauvegarde il y a plus d'une semaine" : "Aucune sauvegarde de tes données", { a: "settings", label: "Réglages" });
  if ("serviceWorker" in navigator) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register("sw.js").catch(() => {}); navigator.serviceWorker.addEventListener("controllerchange", () => { if (had) toast("Nouvelle version prête", { a: "reload", label: "Recharger" }); }); }
})();
