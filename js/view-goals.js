// Onglet Objectifs : semaine en cours, niveau, cadeaux, badges
import { S, saveKv } from "./store.js";
import * as M from "./model.js";
import * as R from "./rewards.js";
import * as P from "./plus.js";
import * as scan from "./scan.js";
import { qr } from "./qr.js";
import * as E from "./engine.js";
import { weekStart } from "./engine.js";
import { kilo, box, confetti, setWho } from "./mascot.js";
import { $, esc, fmt, icon, rb, bar, field, sheet, closeSheet, toast, uid } from "./ui.js";
export const gifts = () => R.pending(M.score().level, S.rewards.opened);
const ringS = (v, g, ic) => {
  const c = 2 * Math.PI * 21,
    k = Math.min(1, v / g);
  return `<span class="rs ${k >= 1 ? "full" : ""}"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="21"/><circle class="v" cx="26" cy="26" r="21" style="stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${(c * (1 - k)).toFixed(1)};opacity:${k ? 1 : 0}"/></svg>${icon(k >= 1 ? "check" : ic)}</span>`;
};
// Barre de niveau, avec le cadeau au bout
export function levelBar() {
  const s = M.score(),
    g = gifts();
  return `<button class="lvl ${g.length ? "won" : ""}" data-a="${g.length ? "openGift" : "tab"}" data-v="objectifs"><span><b>${g.length ? "Un cadeau t'attend" : `Niveau ${s.level}`}</b><small>${g.length ? "Touche pour l'ouvrir" : `${fmt(s.next - s.points)} points avant ${R.GIFTS[s.level + 1] ? "le prochain cadeau" : `le niveau ${s.level + 1}`}`}</small>${bar(s.points - s.from, s.next - s.from, "pp")}</span>${box(g.length ? "shake" : "")}</button>`;
}
export function render() {
  const s = M.score(),
    w = s.week,
    rw = S.rewards,
    ex = rw.extra || [],
    sk = [...R.FREE, ...R.owned(rw.opened, "skin"), ...ex.filter((x) => x.startsWith("skin:")).map((x) => x.slice(5))],
    it = [...R.owned(rw.opened, "item"), ...ex.filter((x) => x.startsWith("item:")).map((x) => x.slice(5))],
    lv = (k, v) => {
      const l = Object.keys(R.GIFTS).find((n) => R.GIFTS[n][0] === k && R.GIFTS[n][1] === v);
      return l ? "Niveau " + l : "Défi";
    },
    goal = (k, ic, l, u) =>
      `<div class="goal">${ringS(w[k][0], w[k][1], ic)}<b>${w[k][0]}<small> / ${w[k][1]}</small></b><span>${l}</span></div>`;
  const all = Object.values(w).every(([v, g]) => v >= g),
    got = s.badges.filter((b) => b.ok).length;
  return `${field("Objectifs", s.streak > 1 ? `${s.streak} semaines réussies d'affilée` : "", `<div class="card hero me">${kilo(all ? "happy" : "open", all ? "lift" : "wave", rw.item)}<div><p>Niveau</p><b>${s.level}</b><small>${fmt(s.points)} points</small></div></div>${levelBar()}`)}
  <section class="card" data-key="wk"><div class="sh"><div><h2>Cette semaine</h2><p>${all ? "Les trois objectifs sont atteints" : `${R.PTS.week} points par objectif atteint`}</p></div></div><div class="goals">${goal("sessions", "seance", "séances")}${goal("protein", "jour", "jours de protéines")}${goal("log", "pen", "jours notés")}</div></section>
  ${chals()}
  <section class="card" data-key="defi"><div class="sh"><div><h2>Défi de la semaine</h2><p>Seul compte le nombre de séances</p></div>${rb("defiMe", "share", "Mon score à montrer")}</div>${board(w.sessions[0])}<div class="two"><button class="btn" data-a="defiScan">${icon("scan")}Scanner un ami</button><button class="btn" data-a="defiPaste">Coller un score</button></div></section>
  <section class="card" data-key="mine"><div class="sh"><div><h2>Mes vrais cadeaux</h2><p>Ce que tu t'offres quand tu tiens</p></div>${rb("mineNew", "plus", "Ajouter un cadeau", "", "tint")}</div>${
    rw.mine.length
      ? rw.mine
          .map((g) => {
            const n = Math.max(0, s.count - g.from),
              ok = n >= g.need;
            return `<div class="row mine" data-key="${esc(g.id)}"><span><b>${esc(g.title)}</b>${g.done ? "<small>Offert</small>" : `${bar(n, g.need, "p")}<small>${ok ? "C'est gagné" : `${n} / ${g.need} séances`}</small>`}</span>${ok && !g.done ? `<button class="pill hot" data-a="mineDone" data-id="${esc(g.id)}">Je me l'offre</button>` : rb("mineDel", "trash", "Supprimer " + g.title, `data-id="${esc(g.id)}"`)}</div>`;
          })
          .join("")
      : `<p class="hint">Exemple : de nouvelles chaussures après 12 séances.</p>`
  }</section>
  <section class="card" data-key="col"><h2>Personnages et thèmes</h2><p class="hint">Trois au choix, les autres se gagnent.</p><div class="skins">${Object.entries(
    R.SKINS,
  )
    .map(([k, [n]]) =>
      sk.includes(k)
        ? `<button data-a="skin" data-v="${k}" aria-pressed="${rw.skin === k}"><i class="kk">${kilo("open", "down", "", "", k)}</i>${n}</button>`
        : `<button disabled aria-label="${n}, à débloquer, ${lv("skin", k)}"><i class="kk lock">${kilo("open", "down", "", "", k)}</i><u>${icon("lock")}</u>${lv("skin", k)}</button>`,
    )
    .join("")}</div>
  </section>
  <section class="card" data-key="itm"><h2>Tenues</h2><div class="skins">${Object.entries(R.ITEMS)
    .map(([k, n]) =>
      it.includes(k)
        ? `<button data-a="item" data-v="${k}" aria-pressed="${rw.item === k}"><i class="kk">${kilo("open", "down", k)}</i>${n}</button>`
        : `<button disabled aria-label="${n}, à débloquer, ${lv("item", k)}"><i class="kk lock">${kilo("open", "down", k)}</i><u>${icon("lock")}</u>${lv("item", k)}</button>`,
    )
    .join("")}</div></section>
  <section class="card" data-key="bdg"><div class="sh"><h2>Badges</h2><p>${got} sur ${s.badges.length}</p></div><div class="badges">${s.badges.map((b) => `<div class="${b.ok ? "ok2" : ""}"><i>${icon(b.ok ? "star" : "lock")}</i><b>${b.label}</b>${b.ok ? "" : `<small>${fmt(b.v, b.id[0] === "t" ? 1 : 0)} / ${b.goal}</small>`}</div>`).join("")}</div></section>
  <p class="hint">Séance ${R.PTS.session} points, journée notée ${R.PTS.log}, protéines atteintes ${R.PTS.protein}, eau et pesée ${R.PTS.water}. Manger moins ou perdre plus vite ne rapporte rien, et au-delà de 5 séances par semaine, le repos vaut mieux.</p>`;
}
// Défi entre inscrits : chacun montre son QR code, l'autre le scanne. Rien ne passe par internet.
const me = () => (S.access && S.access.prenom) || "Moi",
  wk = () => weekStart(M.today());
function board(mine) {
  const f = S.rewards.friends || {},
    l = [{ name: me(), n: mine, you: true }, ...Object.values(f).filter((x) => x.week === wk())].sort((a, b) => b.n - a.n);
  return `<ol class="board">${l.map((x, i) => `<li class="${x.you ? "you" : ""}"><span>${i + 1}</span><b>${esc(x.name)}${x.you ? " (toi)" : ""}</b><em>${x.n} séance${x.n > 1 ? "s" : ""}</em></li>`).join("")}</ol>${l.length < 2 ? `<p class="hint">Scanne le QR code d'un ami inscrit pour le voir ici. Le classement repart à zéro chaque lundi.</p>` : ""}`;
}
async function addFriend(t) {
  const d = P.defiRead(t);
  if (!d) {
    toast("Score illisible");
    return false;
  }
  if (d.week !== wk()) {
    toast("Ce score date d'une autre semaine");
    return false;
  }
  S.rewards.friends = { ...(S.rewards.friends || {}), [d.name.toLowerCase()]: d };
  await saveKv("rewards");
  scan.stop();
  closeSheet();
  toast(`${d.name} ajouté au défi`);
  return true;
}
// Défis : poids au rythme sûr, tour de taille, régularité, protéines, zéro calorie liquide
const cTitle = (c) =>
  ({
    kg: `−${fmt(c.goal, 1)} kg en ${c.weeks} semaines`,
    taille: `−2 cm de tour de taille en ${c.weeks} semaines`,
    seances: `${c.goal} séances en ${c.weeks} semaines`,
    proteines: `${c.goal} jours de protéines en ${c.weeks} semaines`,
    liquides: `${c.weeks} semaines sans calorie liquide`,
  })[c.kind];
const cVal = (c, st) =>
  ({
    kg: `De ${fmt(c.from, 1)} à ${fmt(c.target, 1)} kg, moyenne 7 jours${st.val ? ` : ${fmt(st.val, 1)} kg` : ""}`,
    taille: `De ${fmt(c.from, 1)} à ${fmt(c.target, 1)} cm${st.val ? ` : ${fmt(st.val, 1)} cm` : ""}`,
    seances: `${st.val} sur ${c.goal}`,
    proteines: `${st.val} sur ${c.goal}`,
    liquides: `${st.val} journées sur ${c.goal}, toutes à zéro`,
  })[c.kind];
function chals() {
  const d = M.chalData(),
    l = (S.rewards.chal || []).filter((c) => !c.claimed),
    n = (S.rewards.chal || []).filter((c) => c.claimed).length,
    rate = E.weeklyRate(M.weights(), M.today());
  return `<section class="card" data-key="chal"><div class="sh"><div><h2>Mes défis</h2><p>${n ? `${n} réussi${n > 1 ? "s" : ""}. ` : ""}Une surprise à chaque défi réussi</p></div>${l.length < 3 ? rb("chalNew", "plus", "Nouveau défi", "", "tint") : ""}</div>${
    l.length
      ? l
          .map((c) => {
            const st = P.chalState(c, d);
            return `<div class="chal ${st.won ? "won" : st.lost ? "lost" : ""}"><b>${cTitle(c)}</b><small>${cVal(c, st)}</small>${bar(st.k, 1, "p")}<div class="cf"><small>${st.won ? "Réussi" : st.lost ? "Raté, sans pénalité" : `Encore ${st.left} jour${st.left > 1 ? "s" : ""}`}</small>${st.won ? `<button class="pill hot" data-a="chalWin" data-id="${c.id}">Ouvrir ma surprise</button>` : st.lost ? `<button class="pill" data-a="chalDel" data-id="${c.id}">Retirer</button>` : rb("chalDel", "trash", "Abandonner ce défi", `data-id="${c.id}"`)}</div>${c.kind === "kg" && rate && rate.pct < -1 ? `<p class="hint bad">Tu perds plus de 1 % par semaine. Aller plus vite ne rapporte rien de plus, et le muscle est moins bien protégé.</p>` : ""}</div>`;
          })
          .join("")
      : `<p class="hint">Par exemple, perdre ${d.avg ? fmt((d.avg * P.SAFE_PCT * 4) / 100, 1) : "2,8"} kg en 4 semaines, au rythme sûr de ${String(P.SAFE_PCT).replace(".", ",")} % du poids par semaine.</p>`
  }</section>`;
}
const surpriseView = (r) =>
  r.startsWith("skin:")
    ? `<div class="sw" data-skin="${r.slice(5)}">${kilo("happy", "wave", S.rewards.item, "", r.slice(5))}</div>`
    : kilo("happy", "wave", r.slice(5));
const surpriseName = (r) => (r.startsWith("skin:") ? `${R.SKINS[r.slice(5)][0]} et son thème` : R.ITEMS[r.slice(5)]);
const opened = (l) => {
  const g = R.GIFTS[l];
  return g[0] === "skin"
    ? `<div class="sw" data-skin="${g[1]}">${kilo("happy", "wave", S.rewards.item, "", g[1])}</div>`
    : kilo("happy", "wave", g[1]);
};
export const actions = {
  chalNew: () => {
    const d = M.chalData(),
      opt = Object.entries(P.CHAL).flatMap(([k, x]) => x.weeks.map((w) => ({ k, w, c: P.chalNew(k, w, d) })));
    sheet(
      "Nouveau défi",
      `<p class="hint">Les cibles de poids suivent un rythme sûr : ${String(P.SAFE_PCT).replace(".", ",")} % du poids par semaine, jugé sur la moyenne 7 jours. Réussir plus vite ne rapporte rien de plus.</p>${opt.map(({ k, w, c }) => (c ? `<button class="row" data-a="chalAdd" data-k="${k}" data-w="${w}"><span><b>${cTitle(c)}</b><small>${P.CHAL[k].name}${c.target ? `, cible ${fmt(c.target, 1)} ${k === "kg" ? "kg" : "cm"}` : ""}</small></span>${icon("plus")}</button>` : `<div class="row off"><span><b>${P.CHAL[k].name}, ${w} semaines</b><small>${k === "kg" ? "Il faut 3 pesées sur les 7 derniers jours" : "Il faut un tour de taille mesuré depuis moins de 14 jours, dans Suivi"}</small></span></div>`)).join("")}`,
      { tall: true },
    );
    return false;
  },
  chalAdd: async (x) => {
    const c = P.chalNew(x.k, +x.w, M.chalData());
    if (!c) return false;
    S.rewards.chal = [...(S.rewards.chal || []).filter((q) => q.id !== c.id), c];
    await saveKv("rewards");
    closeSheet();
    toast("Défi lancé");
  },
  chalDel: async (x) => {
    S.rewards.chal = (S.rewards.chal || []).filter((q) => q.id !== x.id);
    await saveKv("rewards");
  },
  chalWin: async (x) => {
    const c = (S.rewards.chal || []).find((q) => q.id === x.id);
    if (!c || !P.chalState(c, M.chalData()).won) return false;
    const r = P.surprise(S.rewards.extra || []);
    c.claimed = true;
    c.reward = r;
    if (r) S.rewards.extra = [...(S.rewards.extra || []), r];
    await saveKv("rewards");
    sheet(
      "Défi réussi",
      `<div class="unbox" data-key="open">${confetti()}${r ? surpriseView(r) : kilo("happy", "lift", S.rewards.item)}<p class="num">${r ? surpriseName(r) : "Défi réussi"}</p><p class="hint">${cTitle(c)}.</p>${r ? `<button class="btn main wide" data-a="${r.split(":")[0]}" data-v="${r.slice(r.indexOf(":") + 1)}" data-c="1">L'utiliser maintenant</button>` : ""}<button class="btn wide" data-a="closeSheet">${r ? "Plus tard" : "Super"}</button></div>`,
    );
    return false;
  },
  defiMe: () => {
    const t = P.defiText(me(), wk(), M.score().week.sessions[0]);
    sheet(
      "Mon score",
      `${qr(t, "Ton ami ouvre Objectifs, Scanner un ami, et vise ce QR code.")}<button class="btn wide" data-a="defiShare">Envoyer par message</button>`,
    );
    return false;
  },
  defiShare: async () => {
    const t = P.defiText(me(), wk(), M.score().week.sessions[0]);
    try {
      await navigator.share({
        text: `${me()} : ${M.score().week.sessions[0]} séances cette semaine sur FitTrack. Pour l'ajouter, copie ce message puis Objectifs, Coller un score.\n${t}`,
      });
    } catch {
      toast("Partage impossible");
    }
    return false;
  },
  defiScan: () => {
    sheet("Scanner un ami", `<div class="cam"><video id="cam" playsinline muted></video><i></i></div><p class="err" id="derr"></p>`, {
      onClose: scan.stop,
    });
    scan.start(
      (c) => addFriend(c).then(() => document.dispatchEvent(new Event("ft-render"))),
      (m) => {
        const e = $("#derr");
        if (e) e.textContent = m;
      },
      ["QRCode"],
    );
    return false;
  },
  defiPaste: async () => {
    let t = "";
    try {
      t = await navigator.clipboard.readText();
    } catch {
      /* refusé */
    }
    if (P.defiRead(t)) return addFriend(t);
    sheet(
      "Coller un score",
      `<textarea id="dtxt" rows="3" aria-label="Score reçu"></textarea><button class="btn main wide" data-a="defiTxt">Ajouter</button>`,
    );
    return false;
  },
  defiTxt: async () => {
    if (await addFriend($("#dtxt").value)) return;
    return false;
  },
  openGift: () => {
    const l = gifts()[0];
    if (!l) return;
    sheet(
      "Niveau " + l,
      `<div class="unbox">${box("shake big")}<button class="btn main wide" data-a="unbox" data-l="${l}">Ouvrir mon cadeau</button></div>`,
    );
    return false;
  },
  unbox: async (x) => {
    const l = +x.l,
      g = R.GIFTS[l];
    if (!S.rewards.opened.includes(l)) S.rewards.opened.push(l);
    await saveKv("rewards");
    sheet(
      "Niveau " + l,
      `<div class="unbox" data-key="open">${confetti()}${opened(l)}<p class="num">${R.giftName(l)}</p><button class="btn main wide" data-a="${g[0]}" data-v="${g[1]}" data-c="1">L'utiliser maintenant</button><button class="btn wide" data-a="closeSheet">Plus tard</button></div>`,
    );
    return false;
  },
  skin: async (x) => {
    S.rewards.skin = x.v;
    applySkin();
    await saveKv("rewards");
    if (x.c) closeSheet();
    toast("Thème changé. Pour l'icône : Réglages, Affichage");
  },
  item: async (x) => {
    S.rewards.item = S.rewards.item === x.v && !x.c ? "" : x.v;
    await saveKv("rewards");
    if (x.c) closeSheet();
  },
  mineNew: () => {
    sheet(
      "Un vrai cadeau",
      `<form data-f="mine"><label for="mt">Ce que tu t'offriras</label><input id="mt" autocomplete="off" maxlength="50" placeholder="Nouvelles chaussures de sport"><h3>Après combien de séances ?</h3><div class="seg" id="mneed">${[6, 12, 24, 48].map((n) => `<button type="button" data-a="mineN" data-n="${n}" aria-pressed="${n === 12}">${n}</button>`).join("")}</div><p class="hint">Le compteur part d'aujourd'hui. Choisis autre chose qu'un repas : un cadeau se garde.</p><button class="btn main wide">Me le promettre</button></form>`,
    );
    return false;
  },
  mineN: (x) => {
    document.querySelectorAll("#mneed button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.n === x.n));
    return false;
  },
  mineDone: async (x) => {
    S.rewards.mine.find((g) => g.id === x.id).done = true;
    await saveKv("rewards");
    const g = S.rewards.mine.find((q) => q.id === x.id);
    sheet(
      "C'est gagné",
      `<div class="unbox">${confetti()}${kilo("happy", "lift", S.rewards.item)}<p class="num">${esc(g.title)}</p><p class="hint">${g.need} séances tenues.</p><button class="btn main wide" data-a="closeSheet">Super</button></div>`,
    );
    return false;
  },
  mineDel: async (x) => {
    S.rewards.mine = S.rewards.mine.filter((g) => g.id !== x.id);
    await saveKv("rewards");
  },
};
export const forms = {
  mine: async () => {
    const t = $("#mt").value.trim();
    if (!t) {
      toast("Écris ton cadeau");
      return false;
    }
    S.rewards.mine.push({ id: uid(), title: t, need: +$('#mneed [aria-pressed="true"]').dataset.n, from: M.score().count, done: false });
    await saveKv("rewards");
    closeSheet();
    toast("Promis");
  },
};
export function applySkin() {
  const h = !S.profile && location.hash.match(/theme=(\w+)/),
    k = h && R.SKINS[h[1]] ? h[1] : R.SKINS[S.rewards.skin] ? S.rewards.skin : "emeraude";
  /* nouvelle icône : le thème du lien, le temps du transfert */ document.documentElement.dataset.skin = k;
  setWho(k);
  document.querySelector('link[rel="apple-touch-icon"]').href = `icons/icon-${k}-180.png`;
  document.querySelector('link[rel="icon"]').href = `icons/icon-${k}-192.png`;
  document.querySelector('meta[name="theme-color"]').content = document.documentElement.hasAttribute("data-black")
    ? "#000000"
    : R.SKINS[k][1];
  try {
    localStorage.setItem("ft-skin", k);
  } catch {
    /* sans effet */
  }
}
// Fin de séance
export const party = (before) => {
  const s = M.score(),
    gain = s.points - before,
    g = gifts(),
    w = s.week.sessions;
  return `<div class="party">${confetti()}${kilo("happy", "lift", S.rewards.item)}<p class="num">+${gain} points</p><div class="dots" aria-hidden="true">${Array.from({ length: Math.max(w[0], w[1]) }, (_, i) => `<i class="${i < w[0] ? "on" : ""}"></i>`).join("")}</div><p>${w[0]} séance${w[0] > 1 ? "s" : ""} sur ${w[1]} cette semaine</p>${g.length ? `<button class="btn popb wide" data-a="openGift">Ouvrir mon cadeau</button>` : ""}</div>`;
};
