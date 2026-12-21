import * as E from "./engine.js";
import { S, saveKv, saveSoon, snaps, packData, unpackData, exportData, checkImport, importData, wipe, put } from "./store.js";
import * as M from "./model.js";
import * as Setup from "./view-setup.js";
import * as Access from "./view-access.js";
import { $, esc, fmt, intro, sheet, toast, confirmSheet, dateFr, icon, copy } from "./ui.js";
import * as Day from "./view-day.js";
import * as Snap from "./snap.js";
let V_mcp = "";
const opt = (o, v) => o.map(([k, l]) => `<option value="${k}" ${String(k) === String(v) ? "selected" : ""}>${l}</option>`).join("");
const num = (id, l, v, key, ph = "") =>
  `<div><label for="${id}">${l}</label><input id="${id}" inputmode="decimal" autocomplete="off" ${key ? `data-i="opt" data-k="${key}"` : ""} value="${v === null || v === undefined ? "" : String(v).replace(".", ",")}" placeholder="${ph}"></div>`;
const sw = (k, l) =>
  `<label class="tick">${l}<input type="checkbox" role="switch" data-i="sw" data-k="${k}" ${S.settings[k] ? "checked" : ""}></label>`;
const fields = (p, first) =>
  `<div class="grid2"><div><label for="sx">Sexe</label><select id="sx">${opt(
    [
      ["H", "Homme"],
      ["F", "Femme"],
    ],
    p.sex,
  )}</select></div>${num("by", "Année de naissance", p.birth)}${num("cm", "Taille (cm)", p.cm)}${first ? num("kg0", "Poids actuel (kg)", null) : ""}${num("tk", "Poids cible (kg)", p.targetKg, "", "Facultatif")}</div><label for="nr">Repas par jour</label><select id="nr">${opt(
    [1, 2, 3, 4, 5].map((n) => [n, n === 1 ? "1 repas" : n + " repas"]),
    S.settings.meals,
  )}</select><label for="act">${first ? "En journée, tu es" : "Journée type, séances comprises"}</label><select id="act">${opt(
    first
      ? [
          ["mixte", "Plutôt assis"],
          ["actif", "Souvent debout ou en mouvement"],
        ]
      : [
          ["assis", "Assis, 0 à 1 séance par semaine"],
          ["mixte", "Assis, 3 à 5 séances par semaine"],
          ["actif", "Debout ou actif, 3 à 5 séances"],
        ],
    p.activity || "mixte",
  )}</select><p class="err" id="perr"></p>`;
// Sur iPhone, l'app installée et Safari ont deux stockages distincts : on installe d'abord, on saisit ensuite.
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
  installed = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
let skip = false;
const install = () =>
  `<div class="hello">${intro("", "FitTrack", "Ajoute d'abord l'app à ton écran d'accueil, c'est là que tes données seront gardées.")}${Access.PRE ? `<section class="card"><h2>Ton code</h2><p class="num">${esc(Access.PRE.split(".")[0])}</p><p class="hint">Copie-le maintenant : l'app installée te le demandera.</p><button class="btn wide" data-a="aCopy" data-c="${esc(Access.PRE)}">Copier mon code</button></section>` : ""}<ol class="steps big-steps"><li>Ouvre cette page dans Safari.</li><li>Touche le bouton Partager, parfois rangé derrière les trois points.</li><li>Choisis « Sur l'écran d'accueil », puis Ajouter.</li><li>Ouvre FitTrack depuis son icône.</li></ol><button class="btn wide" data-a="skipInstall">Continuer dans le navigateur</button></div>`;
export const onboarding = () =>
  !S.profile && ios() && !installed() && !skip
    ? install()
    : Access.needAccess()
      ? Access.gate()
      : S.profile
        ? Setup.step()
        : `<div class="hello">${intro("Étape 1 sur 3", "Ton profil", "Pour calculer tes objectifs. Ces informations restent sur ton téléphone.")}<form class="card" data-f="profile">${fields({}, true)}<button class="btn main wide">Continuer</button></form><button class="btn wide quiet2" data-a="importPick">J'ai déjà une sauvegarde</button><button class="btn wide quiet2" data-a="dataPaste">Récupérer mes données</button><p class="hint">FitTrack donne des estimations, pas un avis médical. Avec un déficit prolongé ou un problème de santé connu, fais-toi suivre par ton médecin.</p></div>`;
export function open() {
  const s = S.settings,
    g = M.goals();
  const g1 = (t, h) => `<section class="card"><h2>${t}</h2>${h}</section>`;
  sheet(
    "Réglages",
    Access.accessCard() +
      g1("Mon profil", `<form data-f="profile">${fields(S.profile)}<button class="btn main wide">Enregistrer</button></form>`) +
      g1(
        "Analyse photo",
        `${sw("photoAI", "Envoyer des photos à analyser")}<p class="hint">${s.photoAI ? "Morphologie, mensurations et repas : la photo part chez Claude, est analysée puis effacée. FitTrack garde seulement le résultat écrit." : "Aucune photo ne part. Tu saisis tes repas et tes mesures à la main."}</p>${
          s.photoAI
            ? `<h3>Photos des repas</h3><div class="seg">${[
                ["serveur", "Mon serveur"],
                ["claude", "Page Claude"],
                ["raccourci", "Raccourci"],
              ]
                .map(([k, l]) => `<button data-a="photoVia" data-v="${k}" aria-pressed="${(s.photoVia || "claude") === k}">${l}</button>`)
                .join(
                  "",
                )}</div><p class="hint">${s.photoVia === "serveur" ? "L'appareil photo s'ouvre dans FitTrack. La photo est réduite sur le téléphone, part chiffrée vers ton propre serveur Cloudflare gratuit, est analysée par Workers AI puis oubliée. Cloudflare n'entraîne pas ses modèles avec." : s.photoVia === "raccourci" ? "Apple Intelligence analyse la photo sur les serveurs Private Cloud Compute d'Apple, sans compte et sans frais. La photo n'est pas gardée dans ta photothèque." : "Claude analyse la photo avec ton abonnement Pro. C'est l'estimation la plus fine."}</p>${s.photoVia === "raccourci" ? `<button class="btn wide" data-a="shortcutHelp">Créer le raccourci FitTrack Repas</button>` : ""}${s.photoVia === "serveur" ? `<form data-f="srv"><label for="su">Adresse du serveur</label><input id="su" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://fittrack-photo.toi.workers.dev" value="${esc(s.srvUrl || "")}"><label for="sk">Clé secrète</label><input id="sk" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(s.srvKey || "")}"><div class="two"><button type="button" class="btn" data-a="srvKey">Nouvelle clé</button><button class="btn main">Enregistrer et tester</button></div><p class="hint" id="srvMsg">${Snap.pret() ? "Serveur renseigné." : "Pas encore de serveur."}</p></form><button class="btn wide" data-a="srvHelp">Installer mon serveur (10 min, gratuit)</button>${Snap.pret() ? `<h3>Connecteur Claude</h3><p class="hint">Envoie la photo ou la description de ton repas à Claude, dans l'app Claude, et demande « ajoute-le à FitTrack ». Claude l'analyse avec ton abonnement et l'envoie à ton serveur ; FitTrack le récupère tout seul à l'ouverture, tu valides les quantités. Aucun copier-coller.</p><button class="btn wide" data-a="mcpHelp">Brancher Claude sur FitTrack</button>` : ""}` : ""}<button class="btn wide" data-a="photos">Analyser une photo et voir les résultats</button>`
            : ""
        }`,
      ) +
      g1(
        "Ma salle",
        `<p class="hint">${esc(M.gym().name)}, ${M.gym().gear.length} équipements.</p><button class="btn wide" data-a="gyms">Changer de salle ou de matériel</button>`,
      ) +
      g1(
        "Affichage",
        `<div class="seg">${[
          ["auto", "Auto"],
          ["light", "Clair"],
          ["dark", "Sombre"],
          ["black", "Noir"],
        ]
          .map(([k, l]) => `<button data-a="theme" data-v="${k}" aria-pressed="${s.theme === k}">${l}</button>`)
          .join(
            "",
          )}</div>${s.theme === "black" ? `<p class="hint">Noir intégral : sur l'écran OLED de l'iPhone, les pixels noirs sont éteints, ce qui économise de la batterie.</p>` : ""}<button class="btn wide" data-a="iconOpen">Changer l'icône de l'écran d'accueil</button>${sw("game", "Objectifs et cadeaux")}${sw("full", "Affichage détaillé")}<p class="hint">Ajoute le café, les répétitions en réserve, la densité en protéines, la dépense mesurée et les réglages fins de chaque séance.</p>`,
      ) +
      g1(
        "Mes données",
        `<p class="hint">Tout reste sur ce téléphone. Si tu supprimes l'app, les données partent avec. ${s.lastExport ? "Dernière sauvegarde : " + dateFr(s.lastExport, { day: "numeric", month: "long" }) + "." : "Aucune sauvegarde pour l'instant."}</p><button class="btn main wide" data-a="export">Sauvegarder mes données</button><button class="btn wide" data-a="importPick">Restaurer une sauvegarde</button><button class="btn wide" data-a="snaps">Copies automatiques</button><button class="btn wide" data-a="checkUpdate">Rechercher une mise à jour</button><button class="btn wide quiet" data-a="askWipe">Tout effacer</button>`,
      ) +
      `<details class="adv"><summary>Réglages avancés${icon("down")}</summary>${
        g1(
          "Morphologie",
          `<p class="hint">${Setup.bodyLine()}</p><button class="btn wide" data-a="body">Affiner ma masse maigre</button>`,
        ) +
        g1(
          "Nutrition",
          `<p class="hint" id="goalNow">${goalTxt(g)}</p><label for="df">Déficit <output id="dfo">${s.deficitPct} %</output></label><input type="range" id="df" data-i="deficit" min="0" max="${E.MAX_DEFICIT}" step="1" value="${s.deficitPct}"><label for="pr">Protéines par kg de masse maigre <output id="pro">${fmt(s.proteinPerFfm, 1)} g</output></label><input type="range" id="pr" data-i="prot" min="1.8" max="2.6" step="0.1" value="${s.proteinPerFfm}"><div class="grid2">${num("cr", "Glucides, repos (g)", s.carbRest, "carbRest")}${num("ct", "Glucides, séance (g)", s.carbTrain, "carbTrain")}${num("wa", "Eau de base (ml)", s.water, "water")}${num("cx", "Cafés max par jour", s.coffeeMax, "coffeeMax")}${num("ch", "Dernier café (h)", s.coffeeHour, "coffeeHour")}</div>${sw("auto", "Utiliser ma dépense mesurée")}${sw("extras", "Toujours afficher les extras")}${sw("windowOn", "Afficher ma fenêtre de repas")}${s.windowOn ? `<div class="grid2">${num("wf", "Début (h)", s.windowFrom, "windowFrom")}${num("wt", "Fin (h)", s.windowTo, "windowTo")}</div>` : ""}`,
        ) +
        g1(
          "Entraînement",
          `<div class="grid2">${num("pw", "Séances par semaine", s.perWeek, "perWeek")}<div><label for="fo">Formule de 1RM</label><select id="fo" data-i="formula">${opt(
            [
              ["epley", "Epley"],
              ["brzycki", "Brzycki"],
            ],
            s.formula,
          )}</select></div></div>${sw("sound", "Son à la fin du repos")}${sw("awake", "Garder l'écran allumé pendant le repos")}<p class="hint">Le reste du temps, l'écran s'éteint normalement pour économiser la batterie.</p>`,
        )
      }</details>` +
      `<p class="hint src">Aliments : Anses, table Ciqual 2025. Produits scannés : Open Food Facts, licence ODbL. Schémas : Everkinetic, licence CC BY-SA 4.0, convertis et recadrés, complétés par des dessins FitTrack. Vidéos : Renaissance Periodization, sur YouTube. Dépenses : Compendium of Physical Activities 2024. Lecteur de codes : zxing-wasm, licence MIT.</p>`,
    { side: true },
  );
}
const goalTxt = (g) =>
  `Aujourd'hui : ${fmt(g.kcal)} kcal, ${fmt(g.protein)} g de protéines, ${fmt(g.carbs)} g de glucides max, ${fmt(g.fat)} g de lipides. Rythme attendu : ${fmt(g.weekly, 2)} kg par semaine.${g.floored ? " Plancher atteint." : ""}`;
const live = () => {
  const e = $("#goalNow");
  if (e) e.textContent = goalTxt(M.goals());
};
export const applyTheme = () => {
  const t = S.settings.theme,
    r = document.documentElement;
  if (t === "auto") r.removeAttribute("data-theme");
  else r.dataset.theme = t === "black" ? "dark" : t;
  r.toggleAttribute("data-black", t === "black");
  document.dispatchEvent(new Event("ft-skin"));
  try {
    localStorage.setItem("ft-theme", t);
  } catch {
    /* sans effet */
  }
};
async function doExport() {
  const who = S.access ? `${S.access.prenom}-${S.access.code.split(".")[0]}-` : "",
    name = `FitTrack-${who.normalize("NFD").replace(/[^\w-]/g, "")}${E.dayKey()}.json`,
    f = new File([JSON.stringify(exportData())], name, { type: "application/json" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] });
    else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(f);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
  } catch (e) {
    if (e.name !== "AbortError") toast("Sauvegarde impossible : " + e.message);
    return;
  }
  S.settings.lastExport = Date.now();
  await saveKv("settings");
  toast("Sauvegarde créée");
}
let pendingImport = null;
export async function readImport(file) {
  try {
    const o = JSON.parse(await file.text()),
      err = checkImport(o);
    if (err) return toast(err);
    pendingImport = o;
    const other = o.owner && S.access && o.owner.code !== S.access.code;
    confirmSheet(
      "Restaurer cette sauvegarde ?",
      `${o.owner ? `C'est la sauvegarde de ${esc(o.owner.prenom)} ${esc(o.owner.nom)}, code ${esc(o.owner.code)}${other ? ", pas la tienne" : ""}. ` : ""}Elle date du ${dateFr(o.exportedAt)} et contient ${o.sessions.length} séance(s), ${o.weights.length} pesée(s) et ${o.days.length} journée(s). Elle remplace tout ce qui est dans l'app.`,
      "Restaurer",
      "doImport",
    );
  } catch {
    toast("Fichier illisible");
  }
}
export const actions = {
  photoVia: async (x) => {
    S.settings.photoVia = x.v;
    await saveKv("settings");
    open();
    return false;
  },
  shortcutHelp: () => {
    sheet(
      "Raccourci FitTrack Repas",
      `<p class="hint">À faire une seule fois, dans l'app Raccourcis. Il faut un iPhone compatible Apple Intelligence.</p><ol class="steps"><li>Ouvre Raccourcis, touche +, puis nomme le raccourci exactement <b>${esc(Day.SHORTCUT)}</b>.</li><li>Ajoute l'action <b>Prendre une photo</b>.</li><li>Ajoute l'action <b>Utiliser le modèle</b> (Apple Intelligence) et choisis le modèle <b>Cloud</b>. Celui de l'appareil ne lit pas les images.</li><li>Dans le champ de la demande, colle le texte ci-dessous, puis insère la variable <b>Photo</b> à la fin.<button class="btn main wide" data-a="copyPrompt">Copier le texte de la demande</button></li><li>Ajoute l'action <b>Copier dans le presse-papiers</b>, avec la réponse du modèle.</li></ol><p class="hint">Ensuite : Nutrition, Prendre la photo. Le raccourci s'ouvre, analyse, copie le résultat. Reviens dans FitTrack et touche Coller le résultat. Les noms exacts des actions peuvent varier d'une version d'iOS à l'autre.</p>`,
      { tall: true },
    );
    return false;
  },
  srvKey: async () => {
    const k = Snap.nouvelleCle();
    $("#sk").value = k;
    $("#sk").type = "text";
    await copy(k);
    toast("Clé créée et copiée : colle-la dans le secret CLE du serveur");
    return false;
  },
  srvHelp: () => {
    sheet(
      "Installer mon serveur photo",
      `<p class="hint">Un petit serveur à toi, sur l'offre gratuite de Cloudflare. Au-delà du quota gratuit du jour, les demandes sont refusées, pas facturées. À faire une fois, de préférence sur ton Mac.</p><ol class="steps"><li>Crée un compte gratuit sur dash.cloudflare.com.</li><li>Va dans Workers et Pages, Créer, puis Worker. Nomme-le fittrack-photo et déploie l'exemple.</li><li>Touche Modifier le code, remplace tout par le code du serveur, puis Déployer.<button class="btn wide" data-a="srvCode">Copier le code du serveur</button></li><li>Dans Paramètres, Liaisons, ajoute Workers AI avec le nom de variable <b>AI</b>.</li><li>Dans Stockage et bases de données, KV, crée un espace nommé fittrack-boite. Puis dans Paramètres, Liaisons du Worker, ajoute ce KV avec le nom de variable <b>BOITE</b>. C'est la boîte où Claude dépose tes repas.</li><li>Dans Paramètres, Variables et secrets, ajoute un secret nommé <b>CLE</b>. Pour la valeur, touche Nouvelle clé dans les réglages de FitTrack et colle-la.</li><li>Copie l'adresse du Worker (elle finit par .workers.dev), colle-la dans Adresse du serveur, puis Enregistrer et tester.</li></ol><p class="hint">Sécurité : connexion chiffrée, serveur qui n'accepte que FitTrack et ta clé, photo jamais enregistrée, ni sur le téléphone ni sur le serveur. Les noms des menus Cloudflare peuvent légèrement changer.</p>`,
      { tall: true },
    );
    return false;
  },
  mcpHelp: async () => {
    const u = await Snap.connecteur();
    sheet(
      "Brancher Claude sur FitTrack",
      `<p class="hint">À faire une fois, sur claude.ai (de préférence sur ton Mac). Le connecteur sert ensuite partout : app Claude sur iPhone, Mac, navigateur.</p><ol class="steps"><li>Copie l'adresse du connecteur. Elle contient un jeton secret : ne la partage pas.<button class="btn main wide" data-a="mcpCopy">Copier l'adresse du connecteur</button></li><li>Sur claude.ai, ouvre Personnaliser, puis Connecteurs, puis Ajouter un connecteur personnalisé.</li><li>Nom : <b>FitTrack</b>. Adresse : colle-la. Connexion : <b>Aucune connexion</b> (le jeton de l'adresse protège l'accès). Ajoute.</li><li>Dans une conversation, envoie la photo de ton assiette ou décris ton repas, et écris « ajoute-le à FitTrack, repas 2 ». Autorise l'outil ajouter_repas la première fois.</li><li>Ouvre FitTrack : le repas apparaît, tu vérifies et tu valides.</li></ol><p class="hint">Sécurité : seul le résultat écrit transite (aliments, grammes, calories), jamais la photo. Il attend au plus 48 heures dans ta boîte, puis il est effacé dès que FitTrack le récupère. Les noms des menus de claude.ai peuvent légèrement changer.</p>`,
      { tall: true },
    );
    V_mcp = u;
    return false;
  },
  mcpCopy: async () => {
    await copy(V_mcp || (await Snap.connecteur()));
    toast("Adresse du connecteur copiée");
    return false;
  },
  srvCode: async () => {
    try {
      const r = await fetch("serveur/worker.js", { cache: "no-store" });
      if (!r.ok) throw new Error();
      await copy(await r.text());
      toast("Code copié");
    } catch {
      toast("Copie impossible hors ligne. Réessaie avec du réseau.");
    }
    return false;
  },
  copyPrompt: async () => {
    await copy(Day.PROMPT_REPAS);
    toast("Texte copié");
    return false;
  },
  checkUpdate: async () => {
    const r = "serviceWorker" in navigator && (await navigator.serviceWorker.getRegistration());
    if (!r) return (toast("Mises à jour indisponibles dans ce navigateur"), false);
    toast("Recherche en cours…");
    try {
      await r.update();
    } catch {
      return (toast("Pas de connexion : réessaie plus tard"), false);
    }
    const w = r.installing || r.waiting;
    if (!w) return (toast("L'app est à jour"), false);
    toast("Téléchargement de la nouvelle version…");
    w.addEventListener("statechange", () => {
      if (w.state === "redundant") toast("Version pas encore prête sur le serveur : réessaie dans 5 minutes");
    });
    return false;
  },
  settings: () => {
    open();
    return false;
  },
  skipInstall: () => {
    skip = true;
  },
  theme: async (x) => {
    S.settings.theme = x.v;
    applyTheme();
    await saveKv("settings");
    document.querySelectorAll('#sheet [data-a="theme"]').forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === x.v));
    return false;
  },
  iconOpen: () => {
    const k = S.rewards.skin || "emeraude",
      l = `https://thomaps.github.io/fittrack/#theme=${k}`;
    sheet(
      "Changer l'icône",
      `<div class="iconp"><img src="icons/icon-${k}-180.png" width="90" height="90" alt="Nouvelle icône"></div><p class="hint">L'iPhone fige l'icône quand on ajoute l'app. On en ajoute donc une nouvelle, on y transfère tes données, et l'ancienne ne part qu'à la fin : rien ne se perd.</p><ol class="steps"><li>Copie tes données. Rien d'autre ne doit être copié avant l'étape 4.<button class="btn main wide" data-a="dataCopy">Copier mes données</button></li><li>Ouvre ce lien dans Safari, puis Partager, « Sur l'écran d'accueil », Ajouter.<button class="btn wide" data-a="aCopy" data-c="${l}">Copier le lien</button></li><li>Ouvre la nouvelle icône.</li><li>Touche « Récupérer mes données », puis Coller.</li><li>Quand tout est là, supprime l'ancienne icône.</li></ol><p class="hint">Par sécurité, fais aussi une sauvegarde dans Fichiers.</p>`,
      { tall: true },
    );
    return false;
  },
  dataCopy: async () => {
    try {
      await navigator.clipboard.writeText(await packData());
      toast("Données copiées");
    } catch {
      toast("Copie refusée : utilise la sauvegarde dans Fichiers");
    }
    return false;
  },
  dataPaste: async () => {
    let t = "";
    try {
      t = await navigator.clipboard.readText();
    } catch {
      /* refusé */
    }
    const o = await unpackData(t);
    if (!o || checkImport(o)) {
      toast("Rien à récupérer : recopie les données depuis l'ancienne icône");
      return false;
    }
    pendingImport = o;
    confirmSheet(
      "Récupérer tes données ?",
      `${o.owner ? `Celles de ${esc(o.owner.prenom)}, ` : ""}${o.sessions.length} séances, ${o.days.length} journées et ${o.weights.length} pesées, copiées le ${dateFr(o.exportedAt)}.`,
      "Récupérer",
      "doImport",
      "",
      false,
    );
    return false;
  },
  export: async () => {
    await doExport();
    document.dispatchEvent(new Event("ft-render"));
    return false;
  },
  snaps: async () => {
    const l = await snaps();
    sheet(
      "Copies automatiques",
      `<p class="hint">L'app garde sur ce téléphone une copie par jour, les trois dernières. Elles servent à revenir en arrière après une erreur, pas à remplacer la sauvegarde : si l'app est supprimée, elles partent avec.</p>${l.length ? l.map((c, i) => `<button class="row" data-a="snapUse" data-n="${i}"><span><b>${dateFr(c.date, { weekday: "long", day: "numeric", month: "long" })}</b><small>${c.data.sessions.length} séances, ${c.data.days.length} journées</small></span>${icon("right")}</button>`).join("") : `<p class="hint">La première copie se fera quand tu quitteras l'app.</p>`}`,
    );
    return false;
  },
  snapUse: async (x) => {
    pendingImport = (await snaps())[+x.n].data;
    confirmSheet("Revenir à cette copie ?", "Tout ce qui a été saisi depuis sera remplacé.", "Revenir à cette copie", "doImport");
    return false;
  },
  importPick: () => {
    $("#file").click();
    return false;
  },
  doImport: async () => {
    if (await importData(pendingImport)) location.reload();
    else toast("Restauration impossible");
    return false;
  },
  askWipe: () => {
    confirmSheet(
      "Tout effacer ?",
      "Profil, repas, séances et pesées seront supprimés de ce téléphone. Fais une sauvegarde avant si tu veux les garder.",
      "Tout effacer",
      "wipe",
    );
    return false;
  },
  wipe: async () => {
    await wipe();
    location.reload();
    return false;
  },
};
export const forms = {
  srv: async () => {
    S.settings.srvUrl = $("#su").value.trim();
    S.settings.srvKey = $("#sk").value.trim();
    await saveKv("settings");
    const m = $("#srvMsg");
    m.className = "hint";
    m.textContent = "Test en cours…";
    try {
      const r = JSON.parse(await Snap.tester());
      open();
      const m2 = $("#srvMsg");
      m2.className = "hint ok";
      m2.textContent = !r.ia
        ? "Serveur joint, mais la liaison Workers AI nommée AI manque."
        : r.boite === false
          ? "Serveur prêt pour les photos. Pour le connecteur Claude, ajoute la liaison KV nommée BOITE."
          : "Serveur prêt. Tu peux prendre ton repas en photo.";
    } catch (e) {
      m.className = "hint bad";
      m.textContent = e.message;
    }
    return false;
  },
  profile: async () => {
    const v = (i) => ($("#" + i) ? E.parseNum($("#" + i).value) : null),
      y = new Date().getFullYear(),
      first = !S.profile,
      p = { sex: $("#sx").value, birth: v("by"), cm: v("cm"), targetKg: v("tk"), activity: $("#act").value },
      kg = v("kg0"),
      bad = (m) => {
        $("#perr").textContent = m;
        return false;
      };
    if (!p.birth || y - p.birth < 18 || y - p.birth > 100)
      return bad("Indique une année de naissance valide. FitTrack calcule pour des adultes de 18 ans et plus.");
    if (!p.cm || p.cm < 130 || p.cm > 230) return bad("Indique une taille entre 130 et 230 cm.");
    if (first && (!kg || kg < 30 || kg > 350)) return bad("Indique un poids entre 30 et 350 kg.");
    if (p.targetKg !== null && E.bmi(p.targetKg, p.cm) < 18.5)
      return bad(`Poids cible trop bas pour ta taille : le minimum est ${fmt(Math.ceil(18.5 * (p.cm / 100) ** 2))} kg.`);
    p.startKg = first ? kg : S.profile.startKg;
    p.body = first ? {} : S.profile.body || {};
    S.profile = p;
    S.settings.meals = +$("#nr").value;
    if (!first) await saveKv("settings");
    if (first) {
      S.settings.setup = "gym";
      if (p.targetKg === null || p.targetKg >= kg) S.settings.deficitPct = 0;
      await put("weights", { date: M.today(), kg: E.round(kg, 1) });
      await saveKv("settings");
    }
    await saveKv("profile");
    if (!first) {
      live();
      toast("Profil enregistré");
      return false;
    }
  },
};
const LIM = {
  carbRest: [20, 500],
  carbTrain: [20, 600],
  water: [1000, 5000],
  coffeeMax: [0, 6],
  coffeeHour: [8, 23],
  windowFrom: [0, 23],
  windowTo: [1, 24],
  perWeek: [1, 7],
};
export const inputs = {
  opt: (el, x) => {
    const v = E.parseNum(el.value),
      [a, b] = LIM[x.k],
      ok = v !== null && v >= a && v <= b;
    el.setAttribute("aria-invalid", !ok);
    if (ok) {
      S.settings[x.k] = Math.round(v);
      saveKv("settings");
      live();
    }
  },
  sw: (el, x) => {
    S.settings[x.k] = el.checked;
    saveKv("settings");
    if (x.k === "full") toast(el.checked ? "Affichage détaillé : macros, café, RIR et réglages fins" : "Affichage simple");
    document.dispatchEvent(new Event("ft-render"));
    if (x.k === "windowOn" || x.k === "full" || x.k === "photoAI") open();
    live();
  },
  deficit: (el) => {
    S.settings.deficitPct = +el.value;
    $("#dfo").textContent = el.value + " %";
    saveSoon("settings");
    live();
  },
  prot: (el) => {
    S.settings.proteinPerFfm = +el.value;
    $("#pro").textContent = fmt(+el.value, 1) + " g";
    saveSoon("settings");
    live();
  },
  formula: (el) => {
    S.settings.formula = el.value;
    saveKv("settings");
  },
};
