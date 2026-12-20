// Outils d'affichage partagés
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const fmt = (v, d = 0) => (v === null || v === undefined || Number.isNaN(v) ? "–" : Number(v).toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: 0 }));
export const signed = (v, d = 1) => { const s = fmt(Math.abs(v), d); return (s === "0" ? "" : v > 0 ? "+" : "−") + s; };
export const dateFr = (t, o = { weekday: "long", day: "numeric", month: "long" }) => new Date(t).toLocaleDateString("fr-FR", o);
export const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0"); };
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const P = {
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  left: '<path d="M14.5 6L9 12l5.5 6"/>', right: '<path d="M9.5 6L15 12l-5.5 6"/>', up: '<path d="M6 14l6-5.5 6 5.5"/>', down: '<path d="M6 10l6 5.5 6-5.5"/>', swap: '<path d="M5 9h13l-3.5-3.5M19 15H6l3.5 3.5"/>', more: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
  jour: '<path d="M4.5 4v5.5a2.5 2.5 0 005 0V4M7 4v16M17.5 20V4c-2.5.8-3.8 3.7-3.8 8h3.8"/>', seance: '<path d="M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10"/>', suivi: '<path d="M4 5v14h16M7.5 14.5l3.5-4 3 2.5 4.5-6"/>',
  scan: '<path d="M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3M8 9v6M11 9v6M13.5 9v6M16 9v6"/>', photo: '<path d="M4 8h3.5L9 5.5h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.2"/>', pen: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', trash: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 12.500h8L17 7"/>', star: '<path d="M12 4l2.400 5.200 5.600.7-4.100 3.900 1.100 5.600L12 16.600 7 19.400l1.100-5.600L4 9.900l5.600-.7z"/>', drop: '<path d="M12 4c3.500 4.300 5.500 7 5.500 9.800a5.500 5.500 0 01-11 0C6.500 11 8.500 8.300 12 4z"/>', cup: '<path d="M5 9h11v5a5 5 0 01-5 5h-1a5 5 0 01-5-5zM16 10.500h1.500a2.200 2.200 0 010 4.500H16M8.500 4v2M12 4v2"/>',
};
export const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
export const info = (k) => `<button class="info" data-a="info" data-k="${k}" aria-label="Voir le calcul">?</button>`;

// Pile de plaques : 20 crans, comme le bloc de charges d'une machine. Le cran jaune marque la position.
export function stack(value, goal, label) {
  const n = 20, r = goal > 0 ? value / goal : 0, full = Math.min(n, Math.round(r * n)), over = r > 1.05;
  let s = ""; for (let i = 0; i < n; i++) s += `<i class="${i < full ? "on" : ""}${i === full - 1 ? " pin" : ""}"></i>`;
  return `<div class="stack${over ? " over" : ""}" role="img" aria-label="${esc(label)} : ${fmt(value)} sur ${fmt(goal)}">${s}</div>`;
}

let toastT;
export function toast(msg, act) {
  const t = $("#toast"); t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button data-a="${act.a}">${esc(act.label)}</button>` : ""}`;
  try { if (t.matches(":popover-open")) t.hidePopover(); t.showPopover(); } catch { t.style.display = "flex"; }
  clearTimeout(toastT); toastT = setTimeout(() => { try { t.hidePopover(); } catch { t.style.display = ""; } }, act ? 6000 : 2600);
}

let closing = null;
export function sheet(title, body, o = {}) {
  const d = $("#sheet"); if (closing) { const f = closing; closing = null; f(); }
  d.className = o.side ? "side" : o.tall ? "tall" : "";
  d.innerHTML = `<header><h2>${esc(title)}</h2><button class="sq" data-a="closeSheet" aria-label="Fermer">${icon("close")}</button></header><div class="body">${body}</div>`;
  closing = o.onClose || null; if (!d.open) d.showModal(); $(".body", d).scrollTop = 0;
}
export function closeSheet() { const d = $("#sheet"); if (d.open) d.close(); }
export function onSheetClosed() { if (closing) { const f = closing; closing = null; f(); } }
export function confirmSheet(title, text, label, a, data = "", danger = true) {
  sheet(title, `<p>${esc(text)}</p><div class="two"><button class="btn" data-a="closeSheet">Annuler</button><button class="btn ${danger ? "danger" : "main"}" data-a="${a}" ${data}>${esc(label)}</button></div>`);
}

// Courbe : points bruts discrets + ligne principale. Le doigt déplace le repère.
const charts = {};
export function chart(id, { line, dots = [], unit, d = 1, goal, aria }) {
  charts[id] = { line, dots, unit, d, goal };
  return `<figure class="chart" id="${id}" tabindex="0" aria-label="${esc(aria)}"></figure>`;
}
export function mountCharts() {
  for (const [id, c] of Object.entries(charts)) {
    const el = document.getElementById(id); if (!el) { delete charts[id]; continue; }
    const W = Math.max(260, el.clientWidth), H = 190, L = 38, R = 14, T = 26, B = 24, ys = [...c.line, ...c.dots].map((p) => p.y);
    let lo = Math.min(...ys), hi = Math.max(...ys); const step = [0.5, 1, 2, 5, 10, 20, 50, 100].find((s) => (hi - lo) / s <= 3) || 200;
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step; if (hi === lo) { hi += step; lo -= step; }
    const xs = [...c.line, ...c.dots].map((p) => p.x), x0 = Math.min(...xs), x1 = Math.max(...xs), X = (x) => (x1 === x0 ? (L + W - R) / 2 : L + ((x - x0) / (x1 - x0)) * (W - L - R)), Y = (y) => T + ((hi - y) / (hi - lo)) * (H - T - B);
    let g = ""; for (let v = lo; v <= hi + 1e-9; v += step) g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, 1)}</text>`;
    const sd = (x) => dateFr(x, { day: "numeric", month: "short" }), last = c.line[c.line.length - 1];
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}<text x="${L}" y="${H - 5}">${sd(x0)}</text>${x1 > x0 ? `<text x="${W - R}" y="${H - 5}" text-anchor="end">${sd(x1)}</text>` : ""}
      ${c.dots.map((p) => `<circle class="raw" cx="${X(p.x)}" cy="${Y(p.y)}" r="2.5"/>`).join("")}<polyline class="ln" points="${c.line.map((p) => X(p.x) + "," + Y(p.y)).join(" ")}"/><circle class="end" cx="${X(last.x)}" cy="${Y(last.y)}" r="5"/><line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/></svg><figcaption></figcaption>`;
    const capt = $("figcaption", el), cross = $(".cross", el); let k = c.line.length - 1;
    const show = (i, on) => { k = i; const p = c.line[i], raw = c.dots.find((q) => q.x === p.x); capt.innerHTML = `<b>${fmt(p.y, c.d)} ${c.unit}</b> ${sd(p.x)}${raw && c.dots.length ? `, pesée ${fmt(raw.y, 1)}` : ""}`; cross.setAttribute("x1", X(p.x)); cross.setAttribute("x2", X(p.x)); cross.setAttribute("visibility", on ? "visible" : "hidden"); };
    const at = (e) => { const b = el.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W; let best = 0; c.line.forEach((p, i) => { if (Math.abs(X(p.x) - px) < Math.abs(X(c.line[best].x) - px)) best = i; }); show(best, true); };
    el.onpointerdown = at; el.onpointermove = at; el.onpointerleave = () => show(c.line.length - 1, false);
    el.onkeydown = (e) => { const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (n) { e.preventDefault(); show(Math.max(0, Math.min(c.line.length - 1, k + n)), true); } }; show(k, false);
  }
}
export async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
