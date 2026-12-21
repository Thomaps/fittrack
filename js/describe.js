// Repas décrit en texte libre, calculé par l'app sur la table Ciqual. Aucune IA : règles et table, donc hors ligne.
// « 200 g de poulet, 150 g de riz, 2 oeufs et 1 c. à soupe d'huile d'olive » → aliments, grammes, calories, fourchette.
import { loadBase, search } from "./foods.js";
import { round } from "./engine.js";

const n = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .replace(/[’']/g, "'");

const NOMBRES = {
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
  demi: 0.5,
  demie: 0.5,
  quart: 0.25,
};

// Unités : grammes par unité (pour un liquide, 1 ml = 1 g)
const UNITES = [
  [/^(kg|kilos?)\b/, 1000],
  [/^(g|gr|grammes?)\b/, 1],
  [/^(cl|centilitres?)\b/, 10],
  [/^(ml|millilitres?)\b/, 1],
  [/^(l|litres?)\b/, 1000],
  [/^(c\.? ?a\.? ?s\.?|cas|cs|cuilleres? a soupe|cuil\.? a soupe|c\.? a soupe)\b/, 15],
  [/^(c\.? ?a\.? ?c\.?|cac|cc|cuilleres? a cafe|cuil\.? a cafe|c\.? a cafe)\b/, 5],
  [/^(bols?)\b/, 250],
  [/^(verres?)\b/, 200],
  [/^(tasses?)\b/, 150],
  [/^(poignees?)\b/, 30],
  [/^(tranches?)\b/, 30],
  [/^(pots?)\b/, 125],
  [/^(boites?)\b/, 140],
  [/^(assiettes?)\b/, 300],
  [/^(portions?|parts?)\b/, null],
  [/^(pieces?|unites?)\b/, null],
];

// Poids d'une pièce ou d'une portion quand rien n'est précisé (portions courantes en France, arrondies)
const PIECE = [
  [/oeuf/, 55],
  [/banane/, 120],
  [/pomme de terre|patate/, 150],
  [/pomme|poire|orange|peche|nectarine/, 150],
  [/clementine|mandarine|abricot|kiwi/, 70],
  [/avocat/, 150],
  [/tomate/, 100],
  [/carotte/, 80],
  [/yaourt|yogourt|skyr|petit suisse|fromage blanc/, 125],
  [/steak|hache/, 125],
  [/escalope|filet|blanc de poulet|cuisse|pave|saumon|cabillaud/, 130],
  [/croissant|pain au chocolat/, 60],
  [/baguette/, 250],
  [/tranche|pain de mie/, 30],
  [/biscuit|galette/, 10],
  [/carre de chocolat|chocolat/, 5],
  [/barre/, 40],
  [/saucisse/, 70],
  [/jambon/, 40],
  [/sardine/, 25],
];
const PORTION = [
  [/haricots? verts?|salade|brocoli|courgette|epinard|legume|chou|poivron|champignon/, 150],
  [/riz|pates|semoule|quinoa|boulgour|lentille|pois chiche|haricot/, 180],
  [/poulet|dinde|boeuf|veau|porc|agneau|viande|poisson|saumon|thon|cabillaud|crevette/, 130],
  [/salade|brocoli|haricot vert|courgette|epinard|legume|chou|poivron|champignon|haricots verts/, 150],
  [/fromage|emmental|comte|mozzarella|feta|chevre/, 30],
  [/pain/, 50],
  [/huile|beurre|mayonnaise|sauce/, 10],
  [/lait|jus|soupe/, 250],
  [/amande|noix|noisette|cacahuete|cajou/, 30],
  [/flocon|avoine|cereale|muesli/, 40],
];
const lire = (tab, s, def) => (tab.find(([r]) => r.test(s)) || [0, def])[1];

// Version la plus courante d'un aliment quand le nom est vague
const PREF = [
  [/^poulet$|^blanc de poulet$|^filet de poulet$/, /^poulet, filet sans peau grille\/poele$/],
  [/^dinde$|^blanc de dinde$/, /filet|escalope/],
  [/^banane$/, /chair sans peau, crue/],
  [/^yaourt$|^yaourt nature$/, /^yaourt ou lait fermente, nature$/],
  [/^oeufs?$/, /^oeuf dur|^oeuf cru/],
  [/^lait$/, /demi-ecreme/],
  [/^pain$/, /baguette/],
  [/^pomme$/, /pulpe et peau, crue|^pomme, crue/],
  [/^fromage blanc$/, /fromage blanc nature/],
];
// Ce que l'on mange est le plus souvent cuit : on préfère la version cuite quand le texte ne dit pas « cru »
const CUIT =
  /riz|pates|semoule|quinoa|boulgour|lentille|pois chiche|haricot|pomme de terre|poulet|dinde|boeuf|steak|veau|porc|saumon|cabillaud|poisson|brocoli|courgette|epinard|haricot vert/;

function aliment(nom) {
  const hits = search(nom).slice(0, 40);
  if (!hits.length) return null;
  const nn = n(nom).trim(),
    pref = PREF.find(([r]) => r.test(nn.replace(/s$/, "")));
  if (pref) {
    const h = hits.find((x) => pref[1].test(n(x.name)));
    if (h) return h;
  }
  if (!/\bcru/.test(nn) && CUIT.test(nn)) {
    const cuit = hits.find((h) => /cuit|grill|poel|vapeur|bouilli|roti|four/.test(n(h.name)) && !/\bcru/.test(n(h.name)));
    if (cuit) return cuit;
  }
  return hits[0];
}

function morceau(t) {
  let s = n(t)
    .replace(/^(avec|plus|et)\s+/, "")
    .trim();
  if (!s) return null;
  let qte = null,
    unite = null;
  const m = s.match(/^(\d+(?:[.,]\d+)?|\d+\/\d+|½|¼)\s*/);
  if (m) {
    const v = m[1];
    qte = v === "½" ? 0.5 : v === "¼" ? 0.25 : v.includes("/") ? +v.split("/")[0] / +v.split("/")[1] : +v.replace(",", ".");
    s = s.slice(m[0].length);
  } else {
    const w = s.match(/^([a-z]+)\s+/);
    if (w && NOMBRES[w[1]] !== undefined) {
      qte = NOMBRES[w[1]];
      s = s.slice(w[0].length);
    }
  }
  for (const [r, g] of UNITES) {
    const u = s.match(r);
    if (u) {
      unite = g;
      s = s.slice(u[0].length).trim();
      if (unite === null) unite = "piece";
      break;
    }
  }
  s = s
    .replace(/^(de la|du|des|de)\s+|^(de l'|d'|l')/, "")
    .replace(/^(la|le|les)\s+/, "")
    .trim();
  if (s.length < 2) return null;
  const f = aliment(s);
  if (!f) return { texte: t.trim(), inconnu: true };
  // Grammes : unité explicite, sinon pièce, sinon portion habituelle
  let g,
    sur = true;
  if (typeof unite === "number") g = (qte ?? 1) * unite;
  else if (qte !== null && unite !== "piece" && qte >= 20)
    g = qte; // « 200 poulet » : des grammes
  else if (qte !== null || unite === "piece") {
    g = (qte ?? 1) * lire(PIECE, s, lire(PORTION, s, 100));
    sur = false;
  } else {
    g = lire(PORTION, s, lire(PIECE, s, 100));
    sur = false;
  }
  const k = g / 100,
    kcal = f.kcal * k,
    marge = sur ? 0.1 : 0.3; // quantité donnée : ±10 % ; portion supposée : ±30 %
  return {
    texte: t.trim(),
    item: {
      name: f.name,
      g: round(g),
      kcal: round(kcal),
      p: round(f.p * k, 1),
      c: round(f.c * k, 1),
      f: round(f.f * k, 1),
      lo: round(kcal * (1 - marge)),
      hi: round(kcal * (1 + marge)),
      liquid: !!f.liquid,
      est: true,
      guess: !sur,
    },
  };
}

export async function decrire(texte) {
  await loadBase();
  const parts = String(texte || "")
    .split(/[,;\n+]|\bet\b|\bavec\b/i)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 25);
  if (!parts.length) throw new Error("Décris ton repas, par exemple : 200 g de poulet, 150 g de riz, 1 c. à soupe d'huile.");
  const res = parts.map(morceau).filter(Boolean),
    items = res.filter((r) => r.item).map((r) => r.item),
    inconnus = res.filter((r) => r.inconnu).map((r) => r.texte);
  if (!items.length)
    throw new Error(`Aucun aliment reconnu${inconnus.length ? " : " + inconnus.join(", ") : ""}. Essaie un nom plus simple.`);
  return { name: "Repas décrit", items, inconnus };
}
