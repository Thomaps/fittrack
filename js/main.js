import * as Store from "./store.js";
import * as Day from "./view-day.js";
import * as Ses from "./view-session.js";
import * as Trk from "./view-track.js";
import * as Set_ from "./view-settings.js";
import * as Setup from "./view-setup.js";
import * as Access from "./view-access.js";
import * as Goals from "./view-goals.js";
import * as Nut from "./view-nutri.js";
import { INFO } from "./info.js";
import { dayKey } from "./engine.js";
import { $, icon, sheet, closeSheet, onSheetClosed, dragToClose, mountCharts, toast } from "./ui.js";
import { morph } from "./morph.js";
import { fillQr } from "./qr.js";
const { S } = Store,
  views = { jour: Day, nutrition: Nut, seance: Ses, objectifs: Goals, suivi: Trk };
let tab = "jour",
  known = dayKey();
const mods = [Day, Nut, Ses, Trk, Set_, Setup, Access, Goals],
  merge = (k) => Object.assign({}, ...mods.map((m) => m[k] || {}));
const actions = {
    ...merge("actions"),
    closeSheet: () => {
      closeSheet();
      return false;
    },
    info: (x) => {
      const [t, h] = INFO[x.k]();
      sheet(t, h);
      return false;
    },
    tab: (x) => {
      if (tab === x.v) window.scrollTo({ top: 0, behavior: "smooth" });
      tab = x.v;
    },
    reload: () => {
      location.reload();
      return false;
    },
  },
  forms = merge("forms"),
  inputs = merge("inputs");
let queued = false,
  last = null;
const pos = {};
// Plusieurs changements dans la même image ne donnent qu'un seul rendu
export function render() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(paint);
}
function paint() {
  queued = false;
  if (!drag) clearPanes();
  if (tab === "objectifs" && !S.settings.game) tab = "jour";
  const ok = !Access.needAccess(),
    on = ok && !!S.profile && !S.settings.setup,
    main = $("#main"),
    id = on ? tab : "first" + ok + (S.profile ? S.settings.setup : "");
  const bc = on ? "" : "first";
  if (document.body.className !== bc) document.body.className = bc;
  const html = on ? views[tab].render() : Set_.onboarding();
  if (id !== last) {
    if (last) pos[last] = scrollY;
    main.innerHTML = html;
    main.classList.remove("in");
    if (!swiped) {
      void main.offsetWidth;
      main.classList.add("in");
    }
    swiped = false;
    window.scrollTo(0, pos[id] || 0);
    last = id;
  } else morph(main, html);
  const T = tabs(),
    i = T.findIndex((x) => x[0] === tab),
    nav = $("#nav");
  nav.style.setProperty("--n", T.length);
  if (!drag) nav.style.setProperty("--p", i);
  morph(
    nav,
    `<i class="lens" aria-hidden="true"></i>` +
      T.map(
        ([k, l]) =>
          `<button data-a="tab" data-v="${k}" ${k === tab ? 'aria-current="page"' : ""}>${icon(k)}<span>${l}</span>${(k === "seance" && S.active) || (k === "objectifs" && on && Goals.gifts().length) ? '<em class="dot"></em>' : ""}</button>`,
      ).join(""),
  );
  if (on && views[tab].mounted) views[tab].mounted();
  mountCharts();
  fillQr();
  Ses.tick();
}
const tabs = () => [
  ["jour", "Jour"],
  ["nutrition", "Nutrition"],
  ["seance", "Séance"],
  ...(S.settings.game ? [["objectifs", "Objectifs"]] : []),
  ["suivi", "Suivi"],
];
// Glisser d'un onglet à l'autre : l'onglet voisin est dessiné à côté, le doigt déplace les deux, tout en transform (GPU)
let drag = null,
  swiped = false;
const panes = [];
function clearPanes() {
  while (panes.length) panes.pop().remove();
}
function pane(k, side) {
  const d = document.createElement("div");
  d.className = "pane";
  d.setAttribute("aria-hidden", "true");
  d.innerHTML = `<div class="pin" style="transform:translate3d(0,${-(pos[k] || 0)}px,0)"><main class="pm">${views[k].render()}</main></div>`;
  d.style.transform = `translate3d(${side * 100}%,0,0)`;
  document.body.append(d);
  panes.push(d);
  return d;
}
const NO = ".week,.chart,input,textarea,select,.seg,.cam,.sets,.skins,.chips,#rest,#nav,.live";
function swipe() {
  const main = $("#main"),
    nav = $("#nav");
  let s = null;
  main.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length > 1 || $("#sheet").open || document.body.className || e.target.closest(NO)) return;
      s = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp, on: false };
    },
    { passive: true },
  );
  main.addEventListener(
    "touchmove",
    (e) => {
      if (!s) return;
      const dx = e.touches[0].clientX - s.x,
        dy = e.touches[0].clientY - s.y,
        W = innerWidth;
      if (!s.on) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          s = null;
          return;
        }
        if (Math.abs(dx) < 12) return;
        const T = tabs().map((x) => x[0]),
          i = T.indexOf(tab);
        s.on = true;
        s.i = i;
        s.T = T;
        drag = true;
        s.prev = i > 0 ? pane(T[i - 1], -1) : null;
        s.next = i < T.length - 1 ? pane(T[i + 1], 1) : null;
        main.style.willChange = "transform";
        nav.classList.add("drag");
        s.x = e.touches[0].clientX;
      }
      let d = e.touches[0].clientX - s.x;
      if ((d > 0 && !s.prev) || (d < 0 && !s.next)) d /= 3;
      s.d = d;
      s.v = d / Math.max(1, e.timeStamp - s.t);
      main.style.transform = `translate3d(${d}px,0,0)`;
      if (s.prev) s.prev.style.transform = `translate3d(${d - W}px,0,0)`;
      if (s.next) s.next.style.transform = `translate3d(${d + W}px,0,0)`;
      nav.style.setProperty("--p", s.i - d / W);
    },
    { passive: true },
  );
  const end = () => {
    if (!s || !s.on) {
      s = null;
      return;
    }
    const W = innerWidth,
      d = s.d || 0,
      go = (Math.abs(d) > W * 0.25 || Math.abs(s.v) > 0.5) && (d < 0 ? s.next : s.prev),
      to = go ? (d < 0 ? -W : W) : 0,
      k = go ? s.T[s.i + (d < 0 ? 1 : -1)] : null,
      st = s;
    s = null;
    const ease = "transform .32s cubic-bezier(.25,.9,.3,1)";
    for (const el of [main, st.prev, st.next]) if (el) el.style.transition = ease;
    main.style.transform = `translate3d(${to}px,0,0)`;
    if (st.prev) st.prev.style.transform = `translate3d(${to - W}px,0,0)`;
    if (st.next) st.next.style.transform = `translate3d(${to + W}px,0,0)`;
    nav.classList.remove("drag");
    nav.style.setProperty("--p", go ? st.i + (d < 0 ? 1 : -1) : st.i);
    setTimeout(() => {
      main.style.transition = main.style.transform = main.style.willChange = "";
      drag = null;
      if (k) {
        pos[tab] = scrollY;
        tab = k;
        swiped = true;
        paint();
      } else clearPanes();
    }, 330);
  };
  main.addEventListener("touchend", end);
  main.addEventListener("touchcancel", end);
}
// Barre d'onglets : on peut aussi poser le doigt et faire glisser la lentille, l'onglet change au relâchement
let noClick = false;
function scrub() {
  const nav = $("#nav");
  let s = null;
  const at = (p) => nav.querySelectorAll("button").forEach((b, i) => b.classList.toggle("hov", i === Math.round(p)));
  nav.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button) return;
      const r = nav.getBoundingClientRect();
      s = { x: e.clientX, r, n: tabs().length, id: e.pointerId, on: false, p: 0 };
    },
    { passive: true },
  );
  nav.addEventListener(
    "pointermove",
    (e) => {
      if (!s || (!s.on && Math.abs(e.clientX - s.x) < 6)) return;
      if (!s.on) {
        s.on = true;
        drag = true;
        nav.classList.add("drag");
        try {
          nav.setPointerCapture(s.id);
        } catch {
          /* sans effet */
        }
      }
      s.p = Math.max(0, Math.min(s.n - 1, (e.clientX - s.r.left - 5) / ((s.r.width - 10) / s.n) - 0.5));
      nav.style.setProperty("--p", s.p);
      at(s.p);
    },
    { passive: true },
  );
  const up = (cancel) => {
    if (!s) return;
    const st = s;
    s = null;
    if (!st.on) return;
    drag = null;
    nav.classList.remove("drag");
    at(-1);
    noClick = true;
    setTimeout(() => (noClick = false), 60);
    const i = Math.round(st.p),
      k = tabs()[i][0];
    nav.style.setProperty("--p", cancel || k === tab ? tabs().findIndex((x) => x[0] === tab) : i);
    if (!cancel && k !== tab) {
      pos[tab] = scrollY;
      tab = k;
      paint();
    }
  };
  nav.addEventListener("pointerup", () => up(false));
  nav.addEventListener("pointercancel", () => up(true));
}
const busy = new Set();
async function run(fn, el, key) {
  if (busy.has(key)) return;
  busy.add(key);
  try {
    const r = await fn(el.dataset, el);
    if (r !== false) render();
  } catch (e) {
    console.error(e);
    toast("Action impossible : " + e.message);
  } finally {
    busy.delete(key);
  }
}
document.addEventListener("click", (e) => {
  if (noClick && e.target.closest("#nav")) return;
  const b = e.target.closest("[data-a]");
  if (b && !b.disabled) {
    if (b.dataset.a === "info") e.preventDefault();
    run(actions[b.dataset.a], b, b.dataset.a);
  } else if (e.target.id === "sheet") closeSheet();
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  run(forms[f.dataset.f], f, "f:" + f.dataset.f);
});
document.addEventListener("input", (e) => {
  const n = e.target.dataset.i;
  if (n && inputs[n] && inputs[n](e.target, e.target.dataset) === true) render();
});
document.addEventListener("focusin", (e) => {
  if (e.target.matches(".set input, .unit input, .grid5 input")) setTimeout(() => e.target.select && e.target.select(), 0);
});
$("#sheet").addEventListener("close", () => {
  if ($("#sheet").open) return;
  onSheetClosed();
  render();
});
$("#file").addEventListener("change", (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (f) Set_.readImport(f);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    Store.flush();
    Ses.tick();
    Store.snapshot(dayKey());
    return;
  }
  Ses.tick();
  if (dayKey() !== known) {
    if (Day.V.date === known) Day.V.date = dayKey();
    known = dayKey();
    if (!$("#sheet").open) render();
  }
});
let rw = innerWidth;
addEventListener("resize", () => {
  if (innerWidth !== rw) {
    rw = innerWidth;
    mountCharts(true);
  }
});
addEventListener("pagehide", () => Store.flush());
dragToClose();
swipe();
scrub();
document.addEventListener("ft-render", render);
// Repas envoyés depuis Claude : relevés à l'ouverture et à chaque retour dans l'app
addEventListener("load", () => setTimeout(() => Day.checkMail(true), 1500));
document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && Day.checkMail());
// Rebond en haut de page : le fond prend la couleur de l'en-tête au lieu de laisser voir le fond de l'app
{
  const r = document.documentElement;
  let top = null;
  const f = () => {
    const t = scrollY < 60;
    if (t !== top) r.classList.toggle("atop", (top = t));
  };
  addEventListener("scroll", f, { passive: true });
  f();
}
document.addEventListener("ft-skin", () => Goals.applySkin());
Store.onSaveError((e) =>
  toast(
    e && e.name === "QuotaExceededError"
      ? "Stockage du téléphone plein : rien n'est enregistré"
      : "Enregistrement impossible. Ferme puis rouvre l'app.",
  ),
);
(async () => {
  await Store.load();
  await Access.check();
  Set_.applyTheme();
  Goals.applySkin();
  if (S.active) tab = "seance";
  render();
  if (Store.volatile) toast("Navigation privée : rien ne sera conservé");

  if ("serviceWorker" in navigator) {
    let had = !!navigator.serviceWorker.controller;
    // Une app rouverte depuis l'arrière-plan ne recharge pas la page : on vérifie au retour, au plus une fois toutes les 30 min
    let seen = Date.now();
    navigator.serviceWorker
      .register("sw.js", { updateViaCache: "none" })
      .then((reg) =>
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState !== "visible" || Date.now() - seen < 18e5) return;
          seen = Date.now();
          reg.update().catch(() => {});
        }),
      )
      .catch(() => {});
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (had) toast("Nouvelle version prête", { a: "reload", label: "Recharger" });
      had = true;
    });
  }
})();
