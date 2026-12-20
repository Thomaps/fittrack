// Entrée avec un code personnel, et liste des inscrits tenue dans l'app du numéro 001
import { BLOQUES, codePour, lireCode, initiales, nomValide } from "./codes.js"; import { S, saveKv } from "./store.js"; import { qr } from "./qr.js"; import { $, esc, icon, intro, rb, toast, sheet, confirmSheet, closeSheet, copy } from "./ui.js";
const dev = location.hostname === "localhost", num = () => (S.access && S.access.num) || 0; // pas de code pendant le développement
export const needAccess = () => !dev && (!num() || BLOQUES.includes(num()));
export const LIEN = "https://thomaps.github.io/fittrack/"; const admin = () => num() === 1; let note = "", neuf = "";
// Lien d'invitation : le code voyage après le #, il n'est jamais envoyé au serveur. Il préremplit la case.
export const PRE = (location.hash.match(/c=([A-Za-z0-9-]{9,14})/) || [])[1] || "";
const lien = (c) => LIEN + (c ? "#c=" + c : ""), phone = () => matchMedia("(pointer: coarse)").matches;
export const invite = (c, who) => `${qr(lien(c), `Scanne avec l'appareil photo de ${who}, puis touche le lien qui apparaît.`)}${c ? `<p class="num mid">${esc(c)}</p>` : ""}`;
const fld = (i, l, o = "") => `<div><label for="${i}">${l}</label><input id="${i}" autocomplete="off" autocorrect="off" spellcheck="false" ${o}></div>`, noms = `<div class="grid2">${fld("ap", "Prénom", 'autocapitalize="words" maxlength="40"')}${fld("an", "Nom", 'autocapitalize="words" maxlength="40"')}</div>`;
export const gate = () => (BLOQUES.includes(num()) ? `<div class="hello">${intro("", "Accès retiré", "Contacte la personne qui t'a donné ton code. Tes données sont toujours sur ce téléphone.")}<button class="btn main wide" data-a="export">Sauvegarder mes données</button></div>`
  : `<div class="hello">${intro("", "FitTrack", "Entre ton nom et le code personnel que tu as reçu.")}<form class="card" data-f="access">${noms}${fld("ac", "Code personnel", `autocapitalize="characters" placeholder="AB-012-K7QM" value="${esc(PRE)}"`)}<p class="err">${esc(note)}</p><button class="btn main wide">Entrer</button></form><button class="btn wide quiet2" data-a="importPick">J'ai une sauvegarde</button><p class="hint">Tout est vérifié sur ton téléphone. Ton nom, ton poids et tes séances n'en sortent pas.</p>${phone() ? "" : `<section class="card"><h2>Installer sur ton iPhone</h2>${invite(PRE, "l'iPhone")}</section>`}</div>`);
export const accessCard = () => (num() ? `<section class="card"><h2>${admin() ? "Codes d'accès" : "Mon accès"}</h2>${admin() ? `<p class="hint">Crée un code pour chaque personne, renvoie-le ou retire-le.</p><button class="btn main wide" data-a="aList">Inscrits et codes</button><h3>Ton code</h3>` : ""}<p class="num">${esc(S.access.code)}</p><button class="btn wide" data-a="aCopy" data-c="${esc(S.access.code)}">Copier mon code</button><button class="btn wide" data-a="aMine">QR code pour un autre appareil</button></section>` : "");
function liste() {
  const l = [...S.members.list].reverse();
  sheet("Inscrits", `${neuf ? `<section class="card new"><p>Code à envoyer</p>${qr(lien(neuf), "À scanner avec l'appareil photo de son iPhone. Il devra ensuite écrire son prénom et son nom.")}<p class="num mid">${esc(neuf)}</p><button class="btn main wide" data-a="aSend" data-c="${esc(neuf)}">Envoyer l'invitation</button></section>` : ""}<form data-f="member">${noms}<p class="err" id="merr2"></p><button class="btn main wide">Créer un autre code</button></form><h3>${l.length + 1} inscrit${l.length ? "s" : ""}</h3>${l.map((m) => `<div class="rec"><button class="row" data-a="aShow" data-n="${m.num}"><span><b>${esc(m.prenom)} ${esc(m.nom)}</b><small>${esc(m.code)}</small></span>${icon("right")}</button>${rb("aDel", "trash", "Retirer " + m.prenom, `data-n="${m.num}"`)}</div>`).join("")}<div class="row"><span><b>${esc(S.access.prenom)} ${esc(S.access.nom)}</b><small>${esc(S.access.code)}, toi</small></span></div><p class="hint">Cette liste reste dans ton app et part avec ta sauvegarde. Un numéro n'est jamais redonné.</p>`, { tall: true });
}
export const actions = {
  aCopy: async (x) => { toast((await copy(x.c)) ? "Code copié" : "Copie impossible : note-le"); return false; }, aList: () => { neuf = ""; liste(); return false; },
  aShow: (x) => { const m = S.members.list.find((q) => q.num === +x.n); sheet(`${m.prenom} ${m.nom}`, `${invite(m.code, "son iPhone")}<button class="btn main wide" data-a="aSend" data-c="${esc(m.code)}">Envoyer l'invitation</button><button class="btn wide" data-a="aList">Retour à la liste</button>`); return false; },
  aMine: () => { sheet("Mon QR code", `${invite(S.access.code, "ton autre appareil")}<p class="hint">Tes données ne passent pas d'un appareil à l'autre : pour les retrouver, utilise la sauvegarde.</p>`); return false; },
  aSend: async (x) => { const text = `Voici ton accès à FitTrack.\nOuvre ce lien dans Safari, ajoute l'app à ton écran d'accueil, puis entre ton nom et ce code : ${x.c}\n${lien(x.c)}`; try { if (navigator.share) await navigator.share({ text }); else { await copy(text); toast("Invitation copiée"); } } catch (e) { if (e.name !== "AbortError") { await copy(text); toast("Invitation copiée"); } } return false; },
  aDel: (x) => { const m = S.members.list.find((q) => q.num === +x.n); confirmSheet("Retirer de la liste ?", `${m.prenom} ${m.nom} disparaît de ta liste. Son code marche encore tant que le numéro ${m.num} n'est pas bloqué dans l'app : demande-le à Claude.`, "Retirer", "aDelOk", `data-n="${m.num}"`); return false; },
  aDelOk: async (x) => { S.members.list = S.members.list.filter((q) => q.num !== +x.n); await saveKv("members"); neuf = ""; liste(); return false; },
};
const val = (i) => $("#" + i).value.trim().replace(/\s+/g, " ");
export const forms = {
  access: async () => {
    const p = val("ap"), n = val("an"), c = await lireCode(val("ac")); if (!nomValide(p) || !nomValide(n)) { note = "Écris ton prénom et ton nom en lettres uniquement."; return; }
    if (!c) { note = "Code incorrect. Vérifie les lettres et les chiffres."; return; } if (c.ini !== initiales(p, n)) { note = "Ce code ne correspond pas à ton prénom et ton nom."; return; } if (BLOQUES.includes(c.num)) { note = "L'accès de ce code a été retiré."; return; }
    note = ""; S.access = { code: c.code, num: c.num, prenom: p, nom: n }; await saveKv("access"); window.scrollTo(0, 0);
  },
  member: async () => {
    const p = val("ap"), n = val("an"), err = (t) => { $("#merr2").textContent = t; return false; }, same = (m) => `${m.prenom} ${m.nom}`.toLowerCase() === `${p} ${n}`.toLowerCase(); if (!nomValide(p) || !nomValide(n)) return err("Écris le prénom et le nom en lettres uniquement."); const d = S.members.list.find(same); if (d) return err(`Déjà inscrit, avec le code ${d.code}.`);
    const k = S.members.last + 1; neuf = await codePour(initiales(p, n), k); S.members.last = k; S.members.list.push({ num: k, prenom: p, nom: n, code: neuf, date: new Date().toISOString().slice(0, 10) }); await saveKv("members"); $("#ap").value = $("#an").value = ""; liste(); $("#sheet .body").scrollTop = 0; return false;
  },
};
