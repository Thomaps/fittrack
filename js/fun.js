// Touches ludiques : émojis, série de jours, quêtes du jour, petites fêtes. Aucun calcul nutritionnel ici.
import { S, list } from "./store.js";
import * as M from "./model.js";
import * as E from "./engine.js";
import { PTS } from "./rewards.js";
import { confetti } from "./mascot.js";

// Émoji d'un aliment d'après son nom : le premier mot-clé trouvé gagne, l'ordre compte
const FOOD = [
  [/caf[ée]|expresso|espresso/, "☕"],
  [/\bth[ée]\b|infusion|tisane/, "🍵"],
  [/\beau\b|perrier|badoit|san pell/, "💧"],
  [/soda|coca|limonade|jus\b|sirop/, "🥤"],
  [/bi[èe]re/, "🍺"],
  [/\bvin\b/, "🍷"],
  [/whey|prot[ée]ine en poudre|shaker/, "🥤"],
  [/crevette|gambas|scampi/, "🍤"],
  [/sushi|maki/, "🍣"],
  [/saumon|thon|cabillaud|colin|merlu|sardine|maquereau|truite|poisson|lieu\b|dorade|bar\b/, "🐟"],
  [/poulet|dinde|volaille|blanc de|aiguillette/, "🍗"],
  [/steak|b[œoe]uf|bœuf|veau|bavette|entrec[ôo]te|hach[ée]|agneau|rumsteck/, "🥩"],
  [/jambon|porc|lardon|bacon|saucisse|chorizo|saucisson/, "🥓"],
  [/burger|hamburger/, "🍔"],
  [/pizza/, "🍕"],
  [/kebab|tacos|wrap|burrito/, "🌯"],
  [/oeuf|œuf|omelette/, "🥚"],
  [/skyr|yaourt|yogourt|fromage blanc|faisselle|petit.suisse/, "🥛"],
  [/lait/, "🥛"],
  [/fromage|emmental|comt[ée]|mozzarella|feta|parmesan|camembert|ch[èe]vre|raclette/, "🧀"],
  [/beurre/, "🧈"],
  [/riz/, "🍚"],
  [/p[âa]tes|spaghetti|tagliatelle|penne|coquillette|lasagne|nouille/, "🍝"],
  [/pain|baguette|toast|biscotte|brioche/, "🍞"],
  [/croissant|viennoiserie/, "🥐"],
  [/flocon|avoine|c[ée]r[ée]ale|muesli|granola/, "🥣"],
  [/pomme de terre|patate|frite|pur[ée]e/, "🥔"],
  [/salade|laitue|roquette|m[âa]che|[ée]pinard/, "🥗"],
  [/brocoli|chou/, "🥦"],
  [/haricot vert|petit pois|edamame/, "🫛"],
  [/lentille|pois chiche|haricot|f[èe]ve/, "🫘"],
  [/tomate/, "🍅"],
  [/carotte/, "🥕"],
  [/courgette|concombre|cornichon/, "🥒"],
  [/aubergine/, "🍆"],
  [/poivron|piment/, "🫑"],
  [/champignon/, "🍄"],
  [/ma[ïi]s/, "🌽"],
  [/oignon|ail\b|[ée]chalote/, "🧅"],
  [/avocat/, "🥑"],
  [/banane/, "🍌"],
  [/pomme/, "🍎"],
  [/poire/, "🍐"],
  [/fraise|framboise|myrtille|fruits rouges/, "🍓"],
  [/orange|cl[ée]mentine|mandarine/, "🍊"],
  [/citron/, "🍋"],
  [/raisin/, "🍇"],
  [/ananas/, "🍍"],
  [/kiwi/, "🥝"],
  [/p[êe]che|abricot|nectarine/, "🍑"],
  [/past[èe]que|melon/, "🍉"],
  [/amande|noix|noisette|cacahu[èe]te|cajou|pistache|ol[ée]agineu/, "🥜"],
  [/huile|olive/, "🫒"],
  [/chocolat|cacao|nutella/, "🍫"],
  [/biscuit|cookie|g[âa]teau|barre/, "🍪"],
  [/glace|sorbet/, "🍨"],
  [/miel|confiture|sucre/, "🍯"],
  [/soupe|velout[ée]|bouillon/, "🍲"],
  [/curry|chili|rago[ûu]t|bolognaise|blanquette/, "🍛"],
];
const norm = (s) => s.toLowerCase().normalize("NFC");
const seen = new Map(); // un nom déjà vu ne repasse pas par les expressions
export const emo = (name = "") => {
  let e = seen.get(name);
  if (e) return e;
  const n = norm(name);
  e = (FOOD.find(([r]) => r.test(n)) || [0, "🍽️"])[1];
  if (seen.size < 2000) seen.set(name, e);
  return e;
};
export const SLOT_EMO = { r1: "☀️", r2: "🌙", r3: "🍴", r4: "🍴", r5: "🍴", ex: "🍪" };
export const MUSCLE_EMO = {
  pecs: "🫁",
  dos: "🦅",
  epaules: "🥥",
  biceps: "💪",
  triceps: "💪",
  quadris: "🦵",
  ischios: "🦵",
  fessiers: "🍑",
  mollets: "🦶",
  abdos: "🧱",
  adducteurs: "🦵",
  cardio: "🚴",
};

// Série de jours : un jour compte s'il a au moins un aliment noté ou une séance. Aujourd'hui vide ne casse pas encore la série.
export const streak = () =>
  M.once("fs" + M.today(), () => {
    const on = new Set(M.sessions().map((s) => s.date));
    for (const d of list("days")) if (M.dayItems(d).length) on.add(d.date);
    const t = M.today(),
      today = on.has(t);
    let n = 0,
      k = today ? t : E.addDays(t, -1);
    while (on.has(k)) {
      n++;
      k = E.addDays(k, -1);
    }
    let best = 0,
      run = 0,
      prev = null;
    for (const x of [...on].sort()) {
      run = prev && E.addDays(prev, 1) === x ? run + 1 : 1;
      best = Math.max(best, run);
      prev = x;
    }
    return { n, today, best };
  });

// Quêtes du jour : les mêmes règles que les points des objectifs, montrées une par une
export function quests(d, g, t) {
  const wt = E.waterTarget(S.settings.water, M.trainMin(d.date)),
    n = d.n || S.settings.meals,
    meals = Array.from({ length: n }, (_, i) => (d.meals["r" + (i + 1)] || []).length > 0).filter(Boolean).length,
    tr = M.isTraining(d.date),
    ses = M.sessions().some((s) => s.date === d.date),
    liq = M.hasDrink(d).length;
  const q = [
    {
      e: "🍽️",
      label: `Noter mes ${n} repas`,
      v: meals,
      goal: n,
      xp: PTS.log,
      a: 'data-a="add" data-k="' + (meals < n ? "r" + (meals + 1) : "r1") + '"',
    },
    {
      e: "🥩",
      label: "Atteindre mes protéines",
      v: Math.round(t.p),
      goal: Math.round(0.9 * g.protein),
      xp: PTS.protein,
      unit: "g",
      a: 'data-a="fill"',
    },
    { e: "💧", label: "Boire mon eau", v: d.water / 1000, goal: wt / 1000, xp: PTS.water, unit: "L", a: 'data-a="water" data-n="250"' },
  ];
  if (tr) q.push({ e: "🏋️", label: "Faire ma séance", v: ses ? 1 : 0, goal: 1, xp: PTS.session, a: 'data-a="tab" data-v="seance"' });
  else q.push({ e: "🥤", label: "Zéro calorie liquide", v: liq || !meals ? 0 : 1, goal: 1, xp: 0, bad: liq > 0 });
  for (const x of q) x.ok = !x.bad && x.v >= x.goal;
  return q;
}

// Une phrase de la mascotte : un fait utile sur la journée, jamais un slogan
export function say(d, g, t, st) {
  const h = new Date().getHours(),
    pl = Math.round(g.protein - t.p),
    kl = Math.round(g.kcal - t.kcal),
    ses = M.sessions().some((s) => s.date === d.date),
    tr = M.isTraining(d.date);
  if (h >= 22 || h < 6) return "😴 Il est tard. Une bonne nuit aide autant que la séance.";
  if (!M.dayItems(d).length)
    return st.n > 1 && !st.today
      ? `🔥 ${st.n} jours d'affilée. Note un repas pour passer à ${st.n + 1}.`
      : "📸 Prends ton premier repas en photo, je compte les calories.";
  if (kl < -100) return `🧯 ${-kl} kcal au-dessus de l'objectif. Demain, on repart au calme.`;
  if (pl > 0 && pl <= 40) return `🥩 Plus que ${pl} g de protéines. Un skyr ou un blanc de poulet et c'est bouclé.`;
  if (pl > 40) return `🥩 Encore ${pl} g de protéines et ${Math.max(0, kl)} kcal à placer.`;
  if (tr && !ses) return "🏋️ Protéines faites. Il reste la séance du jour.";
  return `✨ Protéines atteintes${kl > 0 ? `, ${kl} kcal en réserve` : ""}. Belle journée.`;
}

// Petite fête plein écran : confettis + message, retirée seule après 1,8 s
let partyT;
export function party(text, big = "🎉") {
  if (!S.settings.game) return;
  let el = document.getElementById("party");
  if (!el) {
    el = document.createElement("div");
    el.id = "party";
    el.setAttribute("role", "status");
    document.body.append(el);
  }
  el.innerHTML = `${confetti()}<div class="pbox"><b>${big}</b><p></p></div>`;
  el.querySelector("p").textContent = text;
  el.className = "on";
  clearTimeout(partyT);
  partyT = setTimeout(() => (el.className = ""), 1800);
}
