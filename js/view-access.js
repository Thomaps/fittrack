// Entrée avec un code personnel signé, et liste des inscrits tenue dans l'app de l'administrateur (celle qui a la clé)
import { BLOQUES, signer, lireCode, lireCle, cleKey, initiales, nomValide } from "./codes.js";
import { S, saveKv } from "./store.js";
import { qr } from "./qr.js";
import * as scan from "./scan.js";
import { $, esc, icon, intro, rb, toast, sheet, confirmSheet, closeSheet, copy } from "./ui.js";
const dev = location.hostname === "localhost",
  num = () => (S.access && S.access.num) || 0; // pas de code pendant le développement
export const needAccess = () => !dev && (!num() || BLOQUES.includes(num()));
export const LIEN = "https://thomaps.github.io/fittrack/";
const admin = () => !!(S.admin && S.admin.key);
let note = "",
  neuf = "";
// Au démarrage : un code ancien ou fabriqué ne passe plus
export async function check() {
  if (dev || !S.access) return;
  const c = await lireCode(S.access.code);
  if (!c || c.num !== S.access.num) {
    S.access = null;
    await saveKv("access");
  }
}
// Lien d'invitation : le code voyage après le #, il n'est jamais envoyé au serveur. Il préremplit la case.
export const PRE = (location.hash.match(/c=([A-Za-z0-9._-]{20,120})/) || [])[1] || "";
const lien = (c) => LIEN + (c ? "#c=" + c : ""),
  phone = () => matchMedia("(pointer: coarse)").matches,
  cs = (c) => String(c).split(".")[0];
export const invite = (c, who) =>
  `${qr(lien(c), `Scanne avec l'appareil photo de ${who}, puis touche le lien qui apparaît.`)}${c ? `<p class="num mid">${esc(cs(c))}</p>` : ""}`;
const fld = (i, l, o = "") =>
    `<div><label for="${i}">${l}</label><input id="${i}" autocomplete="off" autocorrect="off" spellcheck="false" ${o}></div>`,
  noms = `<div class="grid2">${fld("ap", "Prénom", 'autocapitalize="words" maxlength="40"')}${fld("an", "Nom", 'autocapitalize="words" maxlength="40"')}</div>`;
export const gate = () =>
  BLOQUES.includes(num())
    ? `<div class="hello">${intro("", "Accès retiré", "Contacte la personne qui t'a donné ton code. Tes données sont toujours sur ce téléphone.")}<button class="btn main wide" data-a="export">Sauvegarder mes données</button></div>`
    : `<div class="hello">${intro("", "FitTrack", "Entre ton nom, puis colle le code reçu dans ton invitation.")}<form class="card" data-f="access">${noms}${fld("ac", "Code personnel", `autocapitalize="off" placeholder="Colle ici ton code" value="${esc(PRE)}"`)}<p class="err">${esc(note)}</p><button class="btn main wide">Entrer</button></form><button class="btn wide quiet2" data-a="dataPaste">Récupérer mes données</button><button class="btn wide quiet2" data-a="importPick">J'ai une sauvegarde</button><button class="btn wide quiet2" data-a="kOpen">J'ai la clé d'administration</button><p class="hint">Tout est vérifié sur ton téléphone. Ton nom, ton poids et tes séances n'en sortent pas.</p>${phone() ? "" : `<section class="card"><h2>Installer sur ton iPhone</h2>${invite(PRE, "l'iPhone")}</section>`}</div>`;
export const accessCard = () =>
  num() || admin()
    ? `<section class="card"><h2>${admin() ? "Codes d'accès" : "Mon accès"}</h2>${admin() ? `<p class="hint">Crée un code pour chaque personne, renvoie-le ou retire-le. Seule ton app peut en créer.</p><button class="btn main wide" data-a="aList">Inscrits et codes</button>` : `<button class="btn wide" data-a="kOpen">J'ai la clé d'administration</button>`}${num() ? `<h3>Ton code</h3><p class="num">${esc(cs(S.access.code))}</p><button class="btn wide" data-a="aCopy" data-c="${esc(S.access.code)}">Copier mon code</button><button class="btn wide" data-a="aMine">QR code pour un autre appareil</button>` : ""}</section>`
    : "";
function liste() {
  const l = [...S.members.list].reverse();
  sheet(
    "Inscrits",
    `${neuf ? `<section class="card new"><p>Code à envoyer</p>${qr(lien(neuf), "À scanner avec l'appareil photo de son iPhone. Il devra ensuite écrire son prénom et son nom.")}<p class="num mid">${esc(cs(neuf))}</p><button class="btn main wide" data-a="aSend" data-c="${esc(neuf)}">Envoyer l'invitation</button></section>` : ""}<form data-f="member">${noms}<p class="err" id="merr2"></p><button class="btn main wide">${neuf ? "Créer un autre code" : "Créer son code"}</button></form><h3>${l.length + 1} inscrit${l.length ? "s" : ""}</h3>${l.map((m) => `<div class="rec"><button class="row" data-a="aShow" data-n="${m.num}"><span><b>${esc(m.prenom)} ${esc(m.nom)}</b><small>${esc(cs(m.code))}</small></span>${icon("right")}</button>${rb("aDel", "trash", "Retirer " + m.prenom, `data-n="${m.num}"`)}</div>`).join("")}${num() ? `<div class="row"><span><b>${esc(S.access.prenom)} ${esc(S.access.nom)}</b><small>${esc(cs(S.access.code))}, toi</small></span></div>` : ""}<p class="hint">Cette liste et la clé restent dans ton app et partent avec ta sauvegarde : garde ce fichier pour toi. Un numéro n'est jamais redonné.</p>`,
    { tall: true },
  );
}
// Import de la clé : par scan du QR code ou par collage. Les inscrits déjà listés reçoivent un code signé, mêmes numéros.
const kSheet = (err = "") =>
  sheet(
    "Clé d'administration",
    `<p class="hint">Elle te permet de créer les codes. Scanne le QR code de la clé avec l'appareil, ou colle le texte qui commence par FITCLE.</p><div class="two"><button class="btn" data-a="kScan">${icon("scan")}Scanner</button><button class="btn" data-a="kPaste">Coller</button></div><div id="kcam"></div>${num() ? "" : `<h3>Ton nom, pour ton propre code</h3><div class="grid2">${fld("kp", "Prénom", 'autocapitalize="words" maxlength="40"')}${fld("kn", "Nom", 'autocapitalize="words" maxlength="40"')}</div>`}<p class="err" id="kerr">${esc(err)}</p>`,
    { onClose: scan.stop },
  );
async function useKey(t) {
  const raw = await lireCle(t);
  if (!raw) return kSheet("Clé refusée : elle ne correspond pas à cette app.");
  let me = null;
  if (!num()) {
    const p = $("#kp") ? $("#kp").value.trim() : "",
      n = $("#kn") ? $("#kn").value.trim() : "";
    if (!nomValide(p) || !nomValide(n)) return kSheet("Clé reconnue. Écris ton prénom et ton nom, puis recommence.");
    me = { p, n };
  }
  scan.stop();
  const k = await cleKey(raw);
  S.admin = { key: raw };
  for (const m of S.members.list) m.code = await signer(k, initiales(m.prenom, m.nom), m.num);
  if (me) {
    const c = await signer(k, initiales(me.p, me.n), 1);
    S.access = { code: c, num: 1, prenom: me.p, nom: me.n };
    await saveKv("access");
  }
  await saveKv("admin");
  await saveKv("members");
  closeSheet();
  toast("Clé installée");
  document.dispatchEvent(new Event("ft-render"));
}
export const actions = {
  aCopy: async (x) => {
    toast((await copy(x.c)) ? "Code copié" : "Copie impossible");
    return false;
  },
  aList: () => {
    neuf = "";
    liste();
    return false;
  },
  aShow: (x) => {
    const m = S.members.list.find((q) => q.num === +x.n);
    sheet(
      `${m.prenom} ${m.nom}`,
      `${invite(m.code, "son iPhone")}<button class="btn main wide" data-a="aSend" data-c="${esc(m.code)}">Envoyer l'invitation</button><button class="btn wide" data-a="aList">Retour à la liste</button>`,
    );
    return false;
  },
  aMine: () => {
    sheet(
      "Mon QR code",
      `${invite(S.access.code, "ton autre appareil")}<p class="hint">Tes données ne passent pas d'un appareil à l'autre : pour les retrouver, utilise la sauvegarde.</p>`,
    );
    return false;
  },
  aSend: async (x) => {
    const text = `Voici ton accès à FitTrack.\nOuvre ce lien dans Safari et ajoute l'app à ton écran d'accueil :\n${lien(x.c)}\nDans l'app, écris ton prénom et ton nom, puis colle ce code :\n${x.c}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await copy(text);
        toast("Invitation copiée");
      }
    } catch (e) {
      if (e.name !== "AbortError") {
        await copy(text);
        toast("Invitation copiée");
      }
    }
    return false;
  },
  aDel: (x) => {
    const m = S.members.list.find((q) => q.num === +x.n);
    confirmSheet(
      "Retirer de la liste ?",
      `${m.prenom} ${m.nom} disparaît de ta liste. Son code marche encore tant que le numéro ${m.num} n'est pas bloqué dans l'app : demande-le à Claude.`,
      "Retirer",
      "aDelOk",
      `data-n="${m.num}"`,
    );
    return false;
  },
  aDelOk: async (x) => {
    S.members.list = S.members.list.filter((q) => q.num !== +x.n);
    await saveKv("members");
    neuf = "";
    liste();
    return false;
  },
  kOpen: () => {
    kSheet();
    return false;
  },
  kScan: () => {
    $("#kcam").innerHTML = `<div class="cam"><video id="cam" playsinline muted></video><i></i></div>`;
    scan.start(
      (c) => useKey(c),
      (m) => {
        const e = $("#kerr");
        if (e) e.textContent = m;
      },
      ["QRCode"],
    );
    return false;
  },
  kPaste: async () => {
    let t = "";
    try {
      t = await navigator.clipboard.readText();
    } catch {
      /* refusé */
    }
    if (!t) {
      $("#kerr").textContent = "Rien à coller : copie d'abord la clé.";
      return false;
    }
    await useKey(t);
    return false;
  },
};
const val = (i) =>
  $("#" + i)
    .value.trim()
    .replace(/\s+/g, " ");
export const forms = {
  access: async () => {
    const p = val("ap"),
      n = val("an"),
      c = await lireCode($("#ac").value);
    if (!nomValide(p) || !nomValide(n)) {
      note = "Écris ton prénom et ton nom en lettres uniquement.";
      return;
    }
    if (!c) {
      note = "Code refusé. Colle le code complet reçu dans ton invitation, sans le modifier.";
      return;
    }
    if (c.ini !== initiales(p, n)) {
      note = "Ce code ne correspond pas à ton prénom et ton nom.";
      return;
    }
    if (BLOQUES.includes(c.num)) {
      note = "L'accès de ce code a été retiré.";
      return;
    }
    note = "";
    S.access = { code: c.code, num: c.num, prenom: p, nom: n };
    await saveKv("access");
    window.scrollTo(0, 0);
  },
  member: async () => {
    const p = val("ap"),
      n = val("an"),
      err = (t) => {
        $("#merr2").textContent = t;
        return false;
      },
      same = (m) => `${m.prenom} ${m.nom}`.toLowerCase() === `${p} ${n}`.toLowerCase();
    if (!nomValide(p) || !nomValide(n)) return err("Écris le prénom et le nom en lettres uniquement.");
    const d = S.members.list.find(same);
    if (d) return err(`Déjà inscrit, avec le code ${cs(d.code)}.`);
    const k = S.members.last + 1;
    neuf = await signer(await cleKey(S.admin.key), initiales(p, n), k);
    S.members.last = k;
    S.members.list.push({ num: k, prenom: p, nom: n, code: neuf, date: new Date().toISOString().slice(0, 10) });
    await saveKv("members");
    $("#ap").value = $("#an").value = "";
    liste();
    $("#sheet .body").scrollTop = 0;
    return false;
  },
};
