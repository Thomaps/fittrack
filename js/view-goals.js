// Onglet Objectifs : semaine en cours, niveau, cadeaux, badges
import { S, saveKv } from "./store.js";
import * as M from "./model.js";
import * as R from "./rewards.js";
import * as P from "./plus.js";
import * as scan from "./scan.js";
import { qr } from "./qr.js";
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
    sk = [...R.FREE, ...R.owned(rw.opened, "skin")],
    it = R.owned(rw.opened, "item"),
    lv = (k, v) => Object.keys(R.GIFTS).find((l) => R.GIFTS[l][0] === k && R.GIFTS[l][1] === v),
    goal = (k, ic, l, u) =>
      `<div class="goal">${ringS(w[k][0], w[k][1], ic)}<b>${w[k][0]}<small> / ${w[k][1]}</small></b><span>${l}</span></div>`;
  const all = Object.values(w).every(([v, g]) => v >= g),
    got = s.badges.filter((b) => b.ok).length;
  return `${field("Objectifs", s.streak > 1 ? `${s.streak} semaines réussies d'affilée` : "", `<div class="card hero me">${kilo(all ? "happy" : "open", all ? "lift" : "wave", rw.item)}<div><p>Niveau</p><b>${s.level}</b><small>${fmt(s.points)} points</small></div></div>${levelBar()}`)}
  <section class="card" data-key="wk"><div class="sh"><div><h2>Cette semaine</h2><p>${all ? "Les trois objectifs sont atteints" : `${R.PTS.week} points par objectif atteint`}</p></div></div><div class="goals">${goal("sessions", "seance", "séances")}${goal("protein", "jour", "jours de protéines")}${goal("log", "pen", "jours notés")}</div></section>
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
        : `<button disabled aria-label="${n}, à débloquer au niveau ${lv("skin", k)}"><i class="kk lock">${kilo("open", "down", "", "", k)}</i><u>${icon("lock")}</u>Niveau ${lv("skin", k)}</button>`,
    )
    .join("")}</div>
  </section>
  <section class="card" data-key="itm"><h2>Tenues</h2><div class="skins">${Object.entries(R.ITEMS)
    .map(([k, n]) =>
      it.includes(k)
        ? `<button data-a="item" data-v="${k}" aria-pressed="${rw.item === k}"><i class="kk">${kilo("open", "down", k)}</i>${n}</button>`
        : `<button disabled aria-label="${n}, à débloquer au niveau ${lv("item", k)}"><i class="kk lock">${kilo("open", "down", k)}</i><u>${icon("lock")}</u>Niveau ${lv("item", k)}</button>`,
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
const opened = (l) => {
  const g = R.GIFTS[l];
  return g[0] === "skin"
    ? `<div class="sw" data-skin="${g[1]}">${kilo("happy", "wave", S.rewards.item, "", g[1])}</div>`
    : kilo("happy", "wave", g[1]);
};
export const actions = {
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
