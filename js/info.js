// Explication de chaque chiffre, avec les valeurs du moment
import * as E from "./engine.js";
import { S } from "./store.js";
import * as M from "./model.js";
import { fmt, signed } from "./ui.js";
import { V } from "./view-day.js";
const li = (a) =>
  `<div class="calc">${a.map(([l, v]) => `<div class="row"><span>${l}</span><span class="val">${v}</span></div>`).join("")}</div>`;
export const INFO = {
  kcal: () => {
    const g = M.goals(V.date),
      p = M.person(V.date),
      m = M.measured(V.date);
    return [
      "Objectif d'énergie",
      li([
        ["Poids utilisé (moyenne 7 jours)", fmt(p.kg, 1) + " kg"],
        ["Repos, Mifflin-St Jeor", fmt(g.mifflin) + " kcal"],
        ["Repos, Katch-McArdle", fmt(g.katch) + " kcal"],
        ["Moyenne des deux", fmt(g.bmr) + " kcal"],
        ["Coefficient d'activité", "× " + fmt(g.factor, 2)],
        ["Dépense théorique", `${fmt(g.bmr * g.factor)} kcal (${fmt(g.low)} à ${fmt(g.high)})`],
        ...(g.source === "measured" ? [["Dépense mesurée, utilisée", fmt(g.tdee) + " kcal"]] : []),
        ["Déficit réglé", fmt(S.settings.deficitPct) + " %"],
        ["Plancher", fmt(g.floor) + " kcal"],
        ["Objectif", `<b>${fmt(g.kcal)} kcal</b>`],
        ["Rythme attendu", fmt(g.weekly, 2) + " kg par semaine"],
      ]) +
        `<p class="hint">Mifflin = 10 × poids + 6,25 × taille − 5 × âge ${p.sex === "F" ? "− 161" : "+ 5"}. Katch = 370 + 21,6 × masse maigre. Plus le poids est élevé, plus les deux formules s'écartent : la moyenne est un point de départ, avec une marge de l'ordre de 10 à 15 %. ${m.ok ? "" : "La dépense mesurée la remplacera après 3 semaines de données."} Le coefficient inclut déjà tes séances : leurs calories ne sont pas rajoutées à l'objectif, pour ne pas les compter deux fois. Plancher : la plus basse des deux dépenses de repos.</p>${g.floored ? `<p class="hint bad">Le déficit réglé passerait sous le plancher : l'objectif est remonté.</p>` : ""}`,
    ];
  },
  protein: () => {
    const g = M.goals(V.date),
      p = M.person(V.date),
      k = S.settings.proteinPerFfm,
      N = {
        device: "Mesure d'appareil",
        formula: "Formule (poids, taille, sexe)",
        tape: "Mètre ruban",
        photo: "Photo, compte pour moitié",
      },
      src = E.leanSources(p);
    return [
      "Objectif de protéines",
      li([
        ["Poids", fmt(p.kg, 1) + " kg"],
        ...src.map((x) => [N[x.k], fmt(x.ffm, 1) + " kg"]),
        ["Masse maigre retenue", `<b>${fmt(g.ffm, 1)} kg</b>`],
        ["Réglage", fmt(k, 1) + " g par kg maigre"],
        ["Objectif", `<b>${fmt(g.protein)} g</b>`],
        ["Fourchette (1,8 à 2,6 g)", `${fmt(g.proteinLow)} à ${fmt(g.proteinHigh)} g`],
      ]) +
        `<p class="hint">Formule : Janmahasatian (2005). Mètre : US Navy (1984), moins précis quand la masse grasse est élevée. Quand ton poids change après une mesure, l'app suppose que 25 % de l'écart est de la masse maigre. Multiplier le poids total par 2 donnerait ${fmt(p.kg * 2)} g, une cible surestimée. En cas de maladie rénale, demande l'avis de ton médecin avant de viser une cible haute.</p>`,
    ];
  },
  tdee: () => {
    const m = M.measured();
    return [
      "Dépense mesurée",
      (m.ok
        ? li([
            ["Apports moyens", fmt(m.intake) + " kcal"],
            ["Tendance du poids", signed(m.slope * 7, 2) + " kg par semaine"],
            ["Équivalent énergie", fmt(-m.slope * E.KCAL_PER_KG) + " kcal par jour"],
            ["Dépense mesurée", `<b>${fmt(m.tdee)} kcal</b>`],
            ["Période", `${m.days} jours, ${m.weighs} pesées, ${m.logged} jours saisis`],
          ])
        : "") +
        `<p class="hint">Dépense = apports moyens − variation de poids par jour × 7 700 kcal. La variation vient d'une régression sur 28 jours au plus. La première semaine est exclue, car la perte d'eau fausse le calcul. Il faut 14 jours, 8 pesées et 75 % des journées avec les deux repas. Un repas oublié fait baisser la dépense mesurée : la valeur est bornée à 30 % autour de la théorie.</p>`,
    ];
  },
  avg: () => [
    "Moyenne 7 jours",
    `<p>Moyenne des pesées des 7 derniers jours. Sel, glucides, hydratation et transit font varier la balance de 1 à 3 kg d'un jour à l'autre. La moyenne montre la tendance réelle, et c'est elle qui sert à tous les calculs.</p>`,
  ],
  e1rm: () => [
    "1RM estimé",
    `<p>Charge maximale théorique sur une répétition, calculée depuis ta meilleure série.</p>${li([
      ["Formule active", S.settings.formula === "epley" ? "Epley : charge × (1 + reps / 30)" : "Brzycki : charge × 36 / (37 − reps)"],
      ["Exemple, 60 kg × 10", fmt(E.e1rm(60, 10, S.settings.formula), 1) + " kg"],
    ])}<p class="hint">Les séries de plus de 12 répétitions et les échauffements sont ignorés, l'estimation y devient trop imprécise. Sert à suivre ta progression sur une même machine, pas à tenter un maximum ni à comparer deux machines.</p>`,
  ],
  progress: () => [
    "Double progression",
    `<p>L'app propose la charge et les répétitions à partir de ta dernière séance.</p>${li([
      ["Toutes les séries en haut de la plage", "Charge disponible suivante"],
      ["Sinon", "Même charge, + 1 répétition"],
      ["Plus de la moitié sous le bas de la plage", "Charge disponible précédente"],
      ["Haut atteint mais à l'échec (RIR 0)", "Même charge"],
    ])}<p class="hint">Les charges disponibles se règlent par machine, et pour tous les haltères dans Ma salle. Pour les tractions assistées, progresser veut dire réduire l'aide.</p>`,
  ],
  rir: () => [
    "RIR, répétitions en réserve",
    `<p>Nombre de répétitions que tu aurais encore pu faire. 2 signifie que tu t'es arrêté deux répétitions avant l'échec. La case est facultative. Entre 1 et 3 convient à la plupart des séries.</p>`,
  ],
  volume: () => [
    "Séries et charge soulevée",
    `<p>Une série effective compte 1 pour le muscle principal et 0,5 pour chaque muscle secondaire. Les échauffements sont exclus.</p><p class="hint">La charge soulevée est la somme de charge × répétitions. Deux machines différentes ne se comparent pas.</p>`,
  ],
  burn: () => [
    "Dépense de la séance",
    li([
      ["Dépense de repos", fmt(M.bmr()) + " kcal par jour"],
      ["Musculation", "3,5 MET"],
      ["Vélo modéré", "6 MET"],
      ["Elliptique modéré", "5 MET"],
    ]) +
      `<p class="hint">(MET − 1) × dépense de repos × durée. 1 MET correspond au repos, retiré ici. Valeurs du Compendium of Physical Activities 2024, le niveau léger de l'elliptique et la marche sont des hypothèses. Vélo avec watts : équation de l'ACSM. Erreur possible de 20 à 30 %. Ce chiffre est indicatif et ne s'ajoute pas à ton objectif.</p>`,
  ],
  water: () => [
    "Objectif d'eau",
    li([
      ["Base réglée", fmt(S.settings.water / 1000, 2) + " L"],
      ["Entraînement du jour", fmt(M.trainMin(V.date)) + " min"],
      ["Objectif", fmt(E.waterTarget(S.settings.water, M.trainMin(V.date)) / 1000, 2) + " L"],
    ]) +
      `<p class="hint">La base se règle dans les réglages. L'app ajoute 0,5 L par heure d'entraînement enregistrée. En partant de 1,5 L, augmente la base par étapes de 25 cl. La soif et la couleur des urines restent de bons repères.</p>`,
  ],
};
