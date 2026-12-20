// Inscription et code personnel. Une fois le code reçu, l'app fonctionne hors ligne.
import { ACCESS_URL } from "./config.js"; import { S, saveKv } from "./store.js"; import { kilo, plate } from "./mascot.js"; import { $, esc, toast, confirmSheet, closeSheet, copy } from "./ui.js";
export const needAccess = () => !!ACCESS_URL && (!S.access || S.access.blocked);
let mode = "new", note = "", sending = false;
const MSG = { invitation: "Code d'invitation incorrect. Demande-le à la personne qui t'a donné le lien.", nom: "Écris ton prénom et ton nom en lettres uniquement.", existe: "Cette personne est déjà inscrite. Utilise ton code personnel, ou demande-le à la personne qui gère la liste.", code: "Code personnel inconnu. Vérifie les lettres et les chiffres.", attente: "Trop de demandes en ce moment. Réessaie dans quelques minutes.", bloque: "Cet accès a été retiré. Contacte la personne qui gère la liste.", reseau: "Pas de réponse. Il faut du réseau pour s'inscrire ; ensuite, l'app marche hors ligne." };
async function call(d) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 25000);
  try { const r = await fetch(ACCESS_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(d), signal: ctl.signal }); const j = await r.json(); return j && typeof j.ok === "boolean" ? j : { ok: false, raison: "reseau" }; } catch { return { ok: false, raison: "reseau" }; } finally { clearTimeout(to); }
}
const fld = (i, l, o = "") => `<label for="${i}">${l}</label><input id="${i}" autocomplete="off" autocorrect="off" spellcheck="false" ${o}>`;
export function gate() {
  if (S.access && S.access.blocked) return `<div class="hello"><section class="field intro" data-key="field">${plate}${kilo("open", "wave")}<div><h1>Accès retiré</h1><p>${MSG.bloque} Tes données sont toujours sur ce téléphone.</p></div></section><button class="btn main wide" data-a="aRetry">Vérifier à nouveau</button><button class="btn wide" data-a="export">Sauvegarder mes données</button></div>`;
  const n = mode === "new";
  return `<div class="hello"><section class="field intro" data-key="field">${plate}${kilo("open", "wave")}<div><h1>FitTrack</h1><p>${n ? "Inscris-toi pour recevoir ton code personnel." : "Entre le code reçu à l'inscription."}</p></div></section><div class="seg views"><button data-a="aMode" data-v="new" aria-pressed="${n}">Première fois</button><button data-a="aMode" data-v="code" aria-pressed="${!n}">J'ai un code</button></div>
  <form class="card" data-f="access" data-key="${mode}">${n ? fld("ai", "Code d'invitation", 'autocapitalize="characters"') + `<div class="grid2"><div>${fld("ap", "Prénom", 'autocapitalize="words" maxlength="40"')}</div><div>${fld("an", "Nom", 'autocapitalize="words" maxlength="40"')}</div></div>` : fld("ac", "Code personnel", 'autocapitalize="characters" placeholder="AB-012-K7QM"')}<p class="err">${esc(note)}</p><button class="btn main wide" ${sending ? "disabled" : ""}>${sending ? "Un instant…" : n ? "Recevoir mon code" : "Entrer"}</button></form>
  ${n ? `<p class="hint">Seuls ton prénom, ton nom, ton code et la date d'inscription sont enregistrés, dans une liste Google privée tenue par la personne qui gère FitTrack. Poids, repas et séances restent sur ton téléphone. Tu peux supprimer ton inscription dans les réglages.</p>` : ""}</div>`;
}
export const welcome = () => (S.access && S.access.fresh ? `<section class="card"><h2>Ton code personnel, ${esc(S.access.prenom)}</h2><p class="num">${esc(S.access.code)}</p><p class="hint">Garde-le : il te servira pour entrer sur un autre téléphone. Il ne transfère pas tes données, c'est la sauvegarde qui le fait.</p><button class="btn wide" data-a="aCopy">Copier mon code</button></section>` : "");
export const accessCard = () => (ACCESS_URL && S.access ? `<section class="card"><h2>Mon accès</h2><p class="num">${esc(S.access.code)}</p><button class="btn wide" data-a="aCopy">Copier mon code</button><button class="btn wide quiet" data-a="aAsk">Supprimer mon inscription</button></section>` : "");
const redraw = () => document.dispatchEvent(new Event("ft-render"));
// Contrôle discret, une fois par semaine et seulement avec du réseau. Sans réponse, rien ne change.
export async function verify(force) {
  if (!ACCESS_URL || !S.access || (!force && (!navigator.onLine || Date.now() - (S.access.seen || 0) < 7 * 864e5))) return; const r = await call({ action: "verifier", code: S.access.code });
  if (r.ok) { S.access.seen = Date.now(); delete S.access.blocked; } else if (r.raison === "bloque") S.access.blocked = true; else { if (force) toast(MSG[r.raison]); return; } await saveKv("access"); redraw();
}
export const actions = {
  aMode: (x) => { mode = x.v; note = ""; }, aCopy: async () => { toast((await copy(S.access.code)) ? "Code copié" : "Copie impossible : note-le"); return false; }, aRetry: async () => { await verify(true); },
  aAsk: () => { confirmSheet("Supprimer ton inscription ?", "Ton nom et ton code sont retirés de la liste, et l'app te demandera une nouvelle inscription. Tes données restent sur ce téléphone.", "Supprimer", "aDel"); return false; },
  aDel: async () => { const r = await call({ action: "supprimer", code: S.access.code }); if (!r.ok && r.raison !== "code") { toast(MSG[r.raison]); return false; } S.access = null; await saveKv("access"); closeSheet(); window.scrollTo(0, 0); },
};
export const forms = {
  access: async () => {
    const v = (i) => $("#" + i).value.trim(), d = mode === "new" ? { action: "inscrire", invitation: v("ai"), prenom: v("ap"), nom: v("an") } : { action: "verifier", code: v("ac") }; note = "";
    if (Object.values(d).some((x) => !x)) { note = "Remplis toutes les cases."; return; } const b = $('[data-f="access"] .btn'); b.disabled = true; b.textContent = "Un instant…"; const r = await call(d); b.disabled = false; b.textContent = mode === "new" ? "Recevoir mon code" : "Entrer";
    if (!r.ok) { note = MSG[r.raison] || MSG.reseau; if (r.raison === "existe") mode = "code"; return; } S.access = { code: String(r.code), prenom: String(r.prenom || ""), seen: Date.now(), fresh: mode === "new" }; await saveKv("access"); window.scrollTo(0, 0);
  },
};
