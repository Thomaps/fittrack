// Composants partagés : une seule source pour les icônes, jauges, feuilles et graphiques
import { morph } from "./morph.js";
import { fillQr } from "./qr.js";
import { kilo } from "./mascot.js";
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const NF = [0, 1, 2].map((d) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: d })),
  DF = {};
export const fmt = (v, d = 0) => (v === null || v === undefined || Number.isNaN(v) ? "–" : NF[d].format(v));
export const signed = (v, d = 1) => {
  const s = fmt(Math.abs(v), d);
  return (s === "0" ? "" : v > 0 ? "+" : "−") + s;
};
export const dateFr = (t, o = { weekday: "long", day: "numeric", month: "long" }) => {
  const k = JSON.stringify(o);
  return (DF[k] = DF[k] || new Intl.DateTimeFormat("fr-FR", o)).format(new Date(t));
};
export const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000)),
    h = Math.floor(s / 3600),
    m = Math.floor(s / 60) % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0");
};
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const P = {
  gear: '<path d="M5 7.500h8.500M18.500 7.500h.5M5 16.500h.5M10.500 16.500H19"/><circle cx="16" cy="7.500" r="2.500"/><circle cx="8" cy="16.500" r="2.500"/>',
  close: '<path d="M7 7l10 10M17 7L7 17"/>',
  plus: '<path d="M12 5.500v13M5.500 12h13"/>',
  minus: '<path d="M5.500 12h13"/>',
  check: '<path d="M5.500 12.500l4.200 4.200 8.800-9.200"/>',
  left: '<path d="M14.500 6l-6 6 6 6"/>',
  right: '<path d="M9.500 6l6 6-6 6"/>',
  up: '<path d="M6 14.500l6-6 6 6"/>',
  down: '<path d="M6 9.500l6 6 6-6"/>',
  swap: '<path d="M5 9h13l-3.500-3.500M19 15H6l3.500 3.500"/>',
  more: '<circle cx="6" cy="12" r=".9"/><circle cx="12" cy="12" r=".9"/><circle cx="18" cy="12" r=".9"/>',
  nutrition:
    '<path d="M12 8.500c-1.500-1.800-5.500-1.700-6 2.200-.5 4.200 2.300 8.800 4.500 8.800.8 0 1-.5 1.500-.5s.7.5 1.500.5c2.200 0 5-4.600 4.500-8.800-.5-3.900-4.500-4-6-2.200zM12 8.500c0-2 .8-3.500 2.500-4"/>',
  jour: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.600"/>',
  seance: '<path d="M7.500 7v10M16.500 7v10M4.500 9.500v5M19.500 9.500v5M7.500 12h9"/>',
  suivi: '<path d="M4.500 16.500l4.500-5 3.500 3 7-8M15.500 6.500h4v4"/>',
  scan: '<path d="M4.500 8.500v-4h4M19.500 8.500v-4h-4M4.500 15.500v4h4M19.500 15.500v4h-4M8.500 9v6M12 9v6M15.500 9v6"/>',
  photo: '<path d="M4 8.500h3.500L9 6h6l1.500 2.500H20v10H4z"/><circle cx="12" cy="13" r="3"/>',
  pen: '<path d="M5 19l1-4L15.500 5.500l3 3L9 18z"/>',
  trash: '<path d="M5.500 7.500h13M9.500 7.500v-2.500h5v2.500M7 7.500l.8 11.500h8.400l.8-11.500"/>',
  share: '<path d="M12 14.500V4.500M8.500 7.500L12 4l3.500 3.500M8 11H6.500v8.500h11V11H16"/>',
  drop: '<path d="M12 4c3.500 4.300 5.500 7 5.500 9.800a5.500 5.500 0 01-11 0C6.500 11 8.500 8.300 12 4z"/>',
  cup: '<path d="M5.500 9h10.500v5a5 5 0 01-5 5h-.5a5 5 0 01-5-5zM16 10.500h1.500a2.200 2.200 0 010 4.500H16M9 4.500v1.500M12.500 4.500v1.500"/>',
  star: '<path d="M12 4.500l2.300 4.800 5.200.7-3.800 3.700.9 5.200L12 16.400l-4.600 2.500.9-5.200L4.500 10l5.200-.7z"/>',
  lock: '<rect x="6" y="10.500" width="12" height="9" rx="2.500"/><path d="M8.500 10.500V8a3.500 3.500 0 017 0v2.500"/>',
  objectifs:
    '<rect x="5" y="10" width="14" height="9.500" rx="2"/><path d="M4 10h16M12 10v9.500M12 10C8 10 6.500 8 7.500 6S11.500 6 12 10c.5-4 3.500-6 4.500-4S16 10 12 10z"/>',
  scale: '<rect x="4.500" y="5" width="15" height="14.500" rx="3.500"/><path d="M8.500 11a4.500 4.500 0 017 0M12 11l1.200-2"/>',
  play: '<path d="M9 6.500l8 5.500-8 5.500z"/>',
};
export const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
export const info = (k) => `<button class="info" data-a="info" data-k="${k}" aria-label="Voir le calcul">?</button>`;
// En-tête : un grand aplat de couleur qui porte le titre et l'essentiel de l'écran
export const field = (t, sub = "", inner = "", cls = "") =>
  `<section class="field ${cls}${inner.includes('class="card hero') ? " hx" : ""}" data-key="field">${top(t, sub)}${inner}</section>`;
// Écrans d'accueil et d'inscription
export const intro = (step, t, sub, mood = "open") =>
  `<section class="field intro" data-key="field">${kilo(mood, "wave")}<div>${step ? `<p class="stepn">${step}</p>` : ""}<h1>${t}</h1><p>${sub}</p></div></section>`;
export const head = (t, sub = "") => field(t, sub);
const top = (t, sub = "") =>
  `<header class="top"><div><h1>${t}</h1>${sub ? `<p>${sub}</p>` : ""}</div><button class="rb" data-a="settings" aria-label="Réglages">${icon("gear")}</button></header>`;
// Actions rondes : même forme partout
export const rb = (a, ic, label, data = "", cls = "") =>
  `<button class="rb ${cls}" data-a="${a}" ${data} aria-label="${esc(label)}">${icon(ic)}</button>`;

export function ring(value, goal, label) {
  const r = 62,
    c = 2 * Math.PI * r,
    k = goal > 0 ? Math.min(1, value / goal) : 0,
    left = goal - value;
  return `<div class="ring ${value > goal * 1.05 ? "over" : ""}" role="img" aria-label="${esc(label)} : ${fmt(value)} sur ${fmt(goal)}"><svg viewBox="0 0 144 144"><circle cx="72" cy="72" r="${r}"/><circle class="v" cx="72" cy="72" r="${r}" style="stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${(c * (1 - k)).toFixed(1)};opacity:${k ? 1 : 0}"/></svg><div><b>${fmt(Math.abs(left))}</b><span>kcal ${left >= 0 ? "restantes" : "en trop"}</span></div></div>`;
}
export const bar = (value, goal, cls = "") =>
  `<i class="bar ${cls}"><b style="transform:scaleX(${goal > 0 ? Math.min(1, value / goal).toFixed(3) : 0})"></b></i>`;

let toastT;
export function toast(msg, act) {
  const t = $("#toast");
  t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button data-a="${act.a}">${esc(act.label)}</button>` : ""}`;
  try {
    if (t.matches(":popover-open")) t.hidePopover();
    t.showPopover();
  } catch {
    t.style.display = "flex";
  }
  clearTimeout(toastT);
  toastT = setTimeout(
    () => {
      try {
        t.hidePopover();
      } catch {
        t.style.display = "";
      }
    },
    act ? 6000 : 2400,
  );
}

let closing = null,
  wipeT = null;
export function sheet(title, body, o = {}) {
  const d = $("#sheet"),
    keep = d.open && d.dataset.t === title;
  clearTimeout(wipeT);
  if (closing) {
    const f = closing;
    closing = null;
    f();
  }
  d.className = o.side ? "side" : o.tall ? "tall" : "";
  d.dataset.t = title;
  closing = o.onClose || null;
  if (keep) {
    morph($(".body", d), body);
    return fillQr(d);
  } // même feuille : rien ne saute, le défilement reste en place
  d.style.transform = "";
  d.innerHTML = `<header><i></i><h2>${esc(title)}</h2><button class="rb" data-a="closeSheet" aria-label="Fermer">${icon("close")}</button></header><div class="body">${body}</div>`;
  if (!d.open) d.showModal();
  fillQr(d);
}
export function closeSheet() {
  const d = $("#sheet");
  if (d.open) d.close();
}
export function onSheetClosed() {
  if (closing) {
    const f = closing;
    closing = null;
    f();
  }
  const d = $("#sheet");
  clearTimeout(wipeT);
  wipeT = setTimeout(() => {
    if (!d.open) {
      d.innerHTML = "";
      d.style.transform = "";
    }
  }, 320);
}
export function confirmSheet(title, text, label, a, data = "", danger = true) {
  sheet(
    title,
    `<p>${esc(text)}</p><div class="two"><button class="btn" data-a="closeSheet">Annuler</button><button class="btn ${danger ? "danger" : "main"}" data-a="${a}" ${data}>${esc(label)}</button></div>`,
  );
}
// Glisser l'en-tête vers le bas ferme la feuille, comme dans une app iOS
export function dragToClose() {
  const d = $("#sheet");
  let y0 = null,
    dy = 0,
    t0 = 0;
  d.addEventListener(
    "touchstart",
    (e) => {
      if (!e.target.closest("header") || e.target.closest("button")) return;
      y0 = e.touches[0].clientY;
      t0 = e.timeStamp;
      dy = 0;
      d.style.transition = "none";
    },
    { passive: true },
  );
  d.addEventListener(
    "touchmove",
    (e) => {
      if (y0 === null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      d.style.transform = `translateY(${dy}px)`;
    },
    { passive: true },
  );
  const end = (e) => {
    if (y0 === null) return;
    y0 = null;
    d.style.transition = "";
    d.style.transform = "";
    if (dy > 110 || (dy > 30 && dy / (e.timeStamp - t0) > 0.6)) closeSheet();
  };
  d.addEventListener("touchend", end);
  d.addEventListener("touchcancel", end);
}

// Courbe : points bruts discrets + ligne principale. Le doigt déplace le repère.
const charts = {};
export function chart(id, { line, dots = [], unit, d = 1, aria, goal = null }) {
  charts[id] = { line, dots, unit, d, goal };
  const l = line[line.length - 1];
  return `<figure class="chart" id="${id}" tabindex="0" aria-label="${esc(aria)}" data-sig="${line.length}-${line[0].x}-${l.x}-${line.reduce((a, p) => a + p.y, 0).toFixed(3)}"></figure>`;
}
export function mountCharts(force) {
  for (const [id, c] of Object.entries(charts)) {
    const el = document.getElementById(id);
    if (!el) {
      delete charts[id];
      continue;
    }
    if (!force && el.drawn === el.dataset.sig) continue;
    el.drawn = el.dataset.sig;
    const W = Math.max(260, el.clientWidth),
      H = 210,
      L = 4,
      R = 36,
      T = 34,
      B = 24,
      ys = [...c.line, ...c.dots].map((p) => p.y);
    let lo = Math.min(...ys),
      hi = Math.max(...ys);
    const gl = c.goal !== null && c.goal !== undefined && c.goal >= lo - (hi - lo) * 0.6 && c.goal <= hi + (hi - lo) * 0.6 ? c.goal : null;
    if (gl !== null) {
      lo = Math.min(lo, gl);
      hi = Math.max(hi, gl);
    }
    const step = [0.5, 1, 2, 5, 10, 20, 50, 100].find((s) => (hi - lo) / s <= 3) || 200;
    lo = Math.floor(lo / step) * step;
    hi = Math.ceil(hi / step) * step;
    if (hi === lo) {
      hi += step;
      lo -= step;
    }
    const x0 = c.line[0].x,
      x1 = c.line[c.line.length - 1].x,
      X = (x) => (x1 === x0 ? (L + W - R) / 2 : L + 4 + ((x - x0) / (x1 - x0)) * (W - L - R - 12)),
      Y = (y) => T + ((hi - y) / (hi - lo)) * (H - T - B),
      f = (v) => v.toFixed(1);
    let g = "";
    for (let v = lo; v <= hi + 1e-9; v += step)
      g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${f(Y(v))}" y2="${f(Y(v))}"/><text x="${W}" y="${f(Y(v) + 4)}" text-anchor="end">${fmt(v, 1)}</text>`;
    const sd = (x) => dateFr(x, { day: "numeric", month: "short" }),
      last = c.line[c.line.length - 1],
      pts = c.line.map((p) => f(X(p.x)) + " " + f(Y(p.y))),
      r = c.dots.length > 120 ? 1.6 : c.dots.length > 40 ? 2.4 : 3.2;
    // un seul tracé pour toutes les pesées : bien plus léger qu'un élément par point
    const thread =
      c.dots.length > 1 && c.dots.length <= 400
        ? `<path class="thr" d="M${c.dots.map((p) => f(X(p.x)) + " " + f(Y(p.y))).join("L")}"/>`
        : ""; // pesées reliées en pointillés
    const raw = c.dots.map((p) => `M${f(X(p.x) - r)} ${f(Y(p.y))}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join("");
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}<text x="${L}" y="${H - 4}">${sd(x0)}</text>${x1 > x0 ? `<text x="${W - R}" y="${H - 4}" text-anchor="end">${sd(x1)}</text>` : ""}<path class="area" d="M${pts.join("L")}L${f(X(x1))} ${H - B}L${f(X(x0))} ${H - B}Z"/>${gl !== null ? `<line class="gl" x1="${L}" x2="${W - R}" y1="${f(Y(gl))}" y2="${f(Y(gl))}"/><text class="glt" x="${L + 4}" y="${f(Y(gl) - 5)}">Objectif ${fmt(gl, 1)}</text>` : ""}${thread}<path class="raw" d="${raw}"/><path class="ln" d="M${pts.join("L")}"/><line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/><circle class="end" cx="${f(X(last.x))}" cy="${f(Y(last.y))}" r="5.500"/></svg><figcaption></figcaption>`;
    const capt = $("figcaption", el),
      cross = $(".cross", el),
      dot = $(".end", el),
      by = new Map(c.dots.map((p) => [p.x, p.y]));
    let k = -1;
    const show = (i, on) => {
      cross.setAttribute("visibility", on ? "visible" : "hidden");
      if (i === k) return;
      k = i;
      const p = c.line[i],
        v = by.get(p.x);
      capt.innerHTML = `<b>${fmt(p.y, c.d)} ${c.unit}</b> ${sd(p.x)}${v !== undefined ? `, pesée ${fmt(v, 1)}` : ""}`;
      cross.setAttribute("x1", X(p.x));
      cross.setAttribute("x2", X(p.x));
      dot.setAttribute("cx", X(p.x));
      dot.setAttribute("cy", Y(p.y));
    };
    let box;
    const at = (e) => {
      if (e.type === "pointerdown" || !box) box = el.getBoundingClientRect();
      const px = ((e.clientX - box.left) / box.width) * W,
        t = x0 + ((px - L - 4) / (W - L - R - 12)) * (x1 - x0);
      let a = 0,
        b = c.line.length - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (c.line[m].x < t) a = m;
        else b = m;
      }
      show(Math.abs(c.line[a].x - t) < Math.abs(c.line[b].x - t) ? a : b, true);
    };
    el.onpointerdown = at;
    el.onpointermove = at;
    el.onpointerleave = el.onpointercancel = () => {
      box = null;
      show(c.line.length - 1, false);
    };
    el.onkeydown = (e) => {
      const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (n) {
        e.preventDefault();
        show(Math.max(0, Math.min(c.line.length - 1, k + n)), true);
      }
    };
    show(c.line.length - 1, false);
  }
}
export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
