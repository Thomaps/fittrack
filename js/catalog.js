// Exercices disponibles dans une salle type Basic-Fit. m : mouvement (sert au remplacement), j : articulations sollicitées.
export const MUSCLES = { pecs: "Pectoraux", dos: "Dos", epaules: "Épaules", biceps: "Biceps", triceps: "Triceps", quadris: "Quadriceps", ischios: "Ischio-jambiers", fessiers: "Fessiers", mollets: "Mollets", abdos: "Abdos", adducteurs: "Adducteurs" };
export const JOINTS = { genoux: "Genoux", lombaires: "Lombaires", epaules: "Épaules", coudes: "Coudes", poignets: "Poignets" };
export const EQUIP = { machine: "Machine guidée", poulie: "Poulie", halteres: "Haltères", banc: "Barre ou banc", corps: "Poids du corps", elastique: "Élastique" };
const x = (id, name, m, muscle, also, eq, j, min, max, inc, rest, cue = "") => ({ id, name, m, muscle, also, eq, j, min, max, inc, rest, cue });
const PUSH = "Expire en poussant, inspire au retour. Ne bloque pas ta respiration.", PULL = "Expire en tirant, inspire au retour.", LEG = "Expire en poussant, inspire à la descente. Ne verrouille pas les genoux et ne bloque pas ta respiration.";
export const EXERCISES = [
  x("chest-press", "Développé assis machine", "poussee-h", "pecs", ["triceps", "epaules"], "machine", ["epaules", "coudes"], 8, 12, 5, 120, PUSH),
  x("dev-incline-halteres", "Développé incliné haltères", "poussee-h", "pecs", ["epaules", "triceps"], "halteres", ["epaules", "poignets"], 8, 12, 2, 120, PUSH),
  x("dev-couche-halteres", "Développé couché haltères", "poussee-h", "pecs", ["triceps", "epaules"], "halteres", ["epaules", "poignets"], 8, 12, 2, 120, PUSH),
  x("dev-couche", "Développé couché barre", "poussee-h", "pecs", ["triceps", "epaules"], "banc", ["epaules", "poignets", "coudes"], 6, 10, 2.5, 150, PUSH),
  x("dev-incline-machine", "Développé incliné machine", "poussee-h", "pecs", ["epaules", "triceps"], "machine", ["epaules", "coudes"], 8, 12, 5, 120, PUSH),
  x("pec-deck", "Pec deck", "ecarte", "pecs", [], "machine", ["epaules"], 10, 15, 5, 75),
  x("ecarte-poulie", "Écarté à la poulie", "ecarte", "pecs", [], "poulie", ["epaules"], 12, 15, 2.5, 75),
  x("tirage-vertical", "Tirage vertical", "tirage-v", "dos", ["biceps"], "poulie", ["epaules", "coudes"], 8, 12, 5, 120, PULL),
  x("tirage-neutre", "Tirage vertical prise neutre", "tirage-v", "dos", ["biceps"], "poulie", ["coudes"], 8, 12, 5, 120, PULL),
  x("tirage-machine", "Tirage vertical machine", "tirage-v", "dos", ["biceps"], "machine", ["epaules"], 8, 12, 5, 120, PULL),
  x("tractions-assistees", "Tractions assistées (charge = assistance)", "tirage-v", "dos", ["biceps"], "machine", ["epaules", "coudes"], 6, 12, 5, 120, PULL),
  x("rowing-machine", "Rowing assis machine", "tirage-h", "dos", ["biceps"], "machine", ["coudes"], 8, 12, 5, 120, PULL),
  x("rowing-poulie", "Rowing assis poulie", "tirage-h", "dos", ["biceps"], "poulie", ["lombaires", "coudes"], 8, 12, 5, 120, PULL),
  x("rowing-appui", "Rowing haltères buste appuyé", "tirage-h", "dos", ["biceps"], "halteres", ["coudes"], 8, 12, 2, 120, PULL),
  x("pull-over-poulie", "Pull-over à la poulie", "tirage-h", "dos", [], "poulie", ["epaules"], 12, 15, 2.5, 75),
  x("dev-epaules-machine", "Développé épaules machine", "poussee-v", "epaules", ["triceps"], "machine", ["epaules", "coudes"], 8, 12, 5, 120, PUSH),
  x("dev-epaules-halteres", "Développé épaules haltères assis", "poussee-v", "epaules", ["triceps"], "halteres", ["epaules", "lombaires"], 8, 12, 2, 120, PUSH),
  x("elev-poulie", "Élévations latérales poulie", "elevation", "epaules", [], "poulie", ["epaules"], 12, 15, 1.25, 60),
  x("elev-halteres", "Élévations latérales haltères", "elevation", "epaules", [], "halteres", ["epaules"], 12, 15, 1, 60),
  x("elev-machine", "Élévations latérales machine", "elevation", "epaules", [], "machine", ["epaules"], 12, 15, 2.5, 60),
  x("oiseau-machine", "Oiseau machine (pec deck inversé)", "arriere-epaule", "epaules", ["dos"], "machine", ["epaules"], 12, 15, 5, 60),
  x("face-pull", "Face pull", "arriere-epaule", "epaules", ["dos"], "poulie", ["epaules"], 12, 15, 2.5, 60),
  x("curl-poulie", "Curl à la poulie", "curl", "biceps", [], "poulie", ["coudes", "poignets"], 10, 15, 2.5, 60),
  x("curl-halteres", "Curl haltères", "curl", "biceps", [], "halteres", ["coudes", "poignets"], 8, 12, 1, 60),
  x("curl-marteau", "Curl marteau", "curl", "biceps", [], "halteres", ["coudes"], 8, 12, 1, 60),
  x("curl-machine", "Curl machine", "curl", "biceps", [], "machine", ["coudes"], 10, 15, 2.5, 60),
  x("triceps-corde", "Extension triceps corde", "ext-coude", "triceps", [], "poulie", ["coudes"], 10, 15, 2.5, 60),
  x("triceps-nuque", "Extension triceps au-dessus de la tête", "ext-coude", "triceps", [], "poulie", ["coudes", "epaules"], 10, 15, 2.5, 60),
  x("triceps-machine", "Dips assis machine", "ext-coude", "triceps", ["pecs"], "machine", ["coudes", "epaules"], 8, 12, 5, 75),
  x("presse", "Presse à cuisses", "squat", "quadris", ["fessiers"], "machine", ["genoux"], 8, 12, 10, 150, LEG),
  x("presse-pieds-hauts", "Presse à cuisses pieds hauts", "squat", "fessiers", ["quadris", "ischios"], "machine", ["genoux"], 10, 12, 10, 150, LEG),
  x("hack-squat", "Hack squat", "squat", "quadris", ["fessiers"], "machine", ["genoux", "lombaires"], 8, 12, 5, 150, LEG),
  x("goblet", "Goblet squat sur boîte", "squat", "quadris", ["fessiers"], "halteres", ["genoux", "lombaires"], 8, 12, 2, 120, LEG),
  x("leg-extension", "Leg extension", "ext-genou", "quadris", [], "machine", ["genoux"], 12, 15, 5, 75),
  x("leg-curl-assis", "Leg curl assis", "flex-genou", "ischios", [], "machine", ["genoux"], 10, 15, 5, 90),
  x("leg-curl-allonge", "Leg curl allongé", "flex-genou", "ischios", [], "machine", ["genoux", "lombaires"], 10, 15, 5, 90),
  x("rdl-halteres", "Soulevé de terre roumain haltères", "charniere", "ischios", ["fessiers"], "halteres", ["lombaires", "poignets"], 8, 12, 2, 120, "Inspire en descendant, expire en remontant. Dos neutre, arrête la descente avant qu'il s'arrondisse."),
  x("hip-thrust-machine", "Hip thrust machine", "charniere", "fessiers", ["ischios"], "machine", [], 8, 12, 5, 120, "Expire en montant, inspire à la descente."),
  x("pull-through", "Pull-through poulie", "charniere", "fessiers", ["ischios"], "poulie", ["lombaires"], 10, 15, 2.5, 90),
  x("abducteurs", "Abducteurs machine", "abduction", "fessiers", [], "machine", [], 12, 20, 5, 60),
  x("adducteurs", "Adducteurs machine", "adduction", "adducteurs", [], "machine", [], 12, 15, 5, 60),
  x("mollets-assis", "Mollets assis machine", "mollets", "mollets", [], "machine", [], 12, 20, 5, 60),
  x("mollets-presse", "Mollets à la presse", "mollets", "mollets", [], "machine", ["genoux"], 12, 20, 10, 60),
  x("pallof", "Pallof press", "tronc", "abdos", [], "poulie", [], 10, 15, 1.25, 60),
  x("crunch-poulie", "Crunch à la poulie", "tronc", "abdos", [], "poulie", ["lombaires"], 10, 15, 2.5, 60),
  x("crunch-machine", "Crunch machine", "tronc", "abdos", [], "machine", ["lombaires"], 10, 15, 5, 60),
  // Peu de matériel : salle communale, maison
  x("dev-sol-halteres", "Développé au sol haltères", "poussee-h", "pecs", ["triceps"], "halteres", ["coudes"], 8, 12, 2, 120, PUSH),
  x("dev-elastique", "Développé debout à l'élastique", "poussee-h", "pecs", ["triceps", "epaules"], "elastique", ["epaules"], 10, 15, 1, 75, PUSH),
  x("pompes-hautes", "Pompes mains surélevées", "poussee-h", "pecs", ["triceps", "epaules"], "corps", ["epaules", "poignets"], 6, 15, 1, 90, PUSH),
  x("ecarte-halteres", "Écarté haltères", "ecarte", "pecs", [], "halteres", ["epaules"], 10, 15, 1, 75),
  x("ecarte-elastique", "Écarté à l'élastique", "ecarte", "pecs", [], "elastique", ["epaules"], 12, 20, 1, 60),
  x("tirage-elastique", "Tirage vertical à l'élastique", "tirage-v", "dos", ["biceps"], "elastique", ["epaules"], 10, 15, 1, 75, PULL),
  x("rowing-un-bras", "Rowing haltère un bras, appui banc", "tirage-h", "dos", ["biceps"], "halteres", ["coudes"], 8, 12, 2, 90, PULL),
  x("rowing-barre", "Rowing barre", "tirage-h", "dos", ["biceps"], "banc", ["lombaires", "coudes"], 8, 12, 2.5, 120, PULL),
  x("rowing-elastique", "Rowing assis à l'élastique", "tirage-h", "dos", ["biceps"], "elastique", ["coudes"], 10, 15, 1, 75, PULL),
  x("extension-dos", "Extension du dos au sol", "tirage-h", "dos", ["fessiers"], "corps", ["lombaires"], 10, 15, 1, 60),
  x("dev-epaules-elastique", "Développé épaules à l'élastique", "poussee-v", "epaules", ["triceps"], "elastique", ["epaules"], 10, 15, 1, 75, PUSH),
  x("elev-elastique", "Élévations latérales à l'élastique", "elevation", "epaules", [], "elastique", ["epaules"], 12, 20, 1, 60),
  x("oiseau-halteres", "Oiseau haltères buste appuyé", "arriere-epaule", "epaules", ["dos"], "halteres", ["epaules"], 12, 15, 1, 60),
  x("oiseau-elastique", "Écarté arrière à l'élastique", "arriere-epaule", "epaules", ["dos"], "elastique", ["epaules"], 12, 20, 1, 60),
  x("y-sol", "Élévations en Y au sol", "arriere-epaule", "epaules", ["dos"], "corps", ["epaules"], 10, 15, 1, 60),
  x("curl-barre", "Curl barre", "curl", "biceps", [], "banc", ["coudes", "poignets"], 8, 12, 2.5, 60),
  x("curl-elastique", "Curl à l'élastique", "curl", "biceps", [], "elastique", ["coudes"], 12, 20, 1, 60),
  x("triceps-haltere", "Extension triceps haltère, à deux mains", "ext-coude", "triceps", [], "halteres", ["coudes", "epaules"], 10, 15, 1, 60),
  x("triceps-elastique", "Extension triceps à l'élastique", "ext-coude", "triceps", [], "elastique", ["coudes"], 12, 20, 1, 60),
  x("pompes-serrees", "Pompes serrées mains surélevées", "ext-coude", "triceps", ["pecs"], "corps", ["coudes", "poignets"], 6, 12, 1, 75, PUSH),
  x("squat-chaise", "Squat sur chaise", "squat", "quadris", ["fessiers"], "corps", ["genoux"], 8, 15, 1, 90, LEG),
  x("montee-marche", "Montée sur marche avec appui", "squat", "quadris", ["fessiers"], "corps", ["genoux"], 8, 12, 1, 90, LEG),
  x("leg-ext-elastique", "Extension de jambe à l'élastique", "ext-genou", "quadris", [], "elastique", ["genoux"], 12, 20, 1, 60),
  x("leg-curl-elastique", "Leg curl à l'élastique", "flex-genou", "ischios", [], "elastique", ["genoux"], 12, 20, 1, 60),
  x("pont-talons", "Pont fessier, talons éloignés", "flex-genou", "ischios", ["fessiers"], "corps", [], 10, 15, 1, 60),
  x("rdl-barre", "Soulevé de terre roumain barre", "charniere", "ischios", ["fessiers"], "banc", ["lombaires"], 8, 12, 2.5, 120, "Inspire en descendant, expire en remontant. Dos neutre, arrête la descente avant qu'il s'arrondisse."),
  x("pont-fessier", "Pont fessier au sol", "charniere", "fessiers", ["ischios"], "corps", [], 12, 20, 1, 60, "Expire en montant, inspire à la descente."),
  x("abduction-elastique", "Abduction à l'élastique", "abduction", "fessiers", [], "elastique", [], 15, 25, 1, 45),
  x("abduction-cote", "Abduction couché sur le côté", "abduction", "fessiers", [], "corps", [], 12, 20, 1, 45),
  x("adduction-coussin", "Adduction, coussin serré", "adduction", "adducteurs", [], "corps", [], 12, 20, 1, 45),
  x("mollets-halteres", "Mollets debout haltères", "mollets", "mollets", [], "halteres", [], 12, 20, 2, 60),
  x("mollets-marche", "Mollets debout sur marche", "mollets", "mollets", [], "corps", [], 12, 25, 1, 45),
  x("pallof-elastique", "Pallof press à l'élastique", "tronc", "abdos", [], "elastique", [], 10, 15, 1, 45),
  x("dead-bug", "Dead bug", "tronc", "abdos", [], "corps", [], 8, 12, 1, 45, "Expire en étendant, bas du dos collé au sol."),
];
// Matériel d'une salle, par groupe
export const GEAR = {
  Haut: { "m-chest": "Développé assis", "m-incline": "Développé incliné", "m-pecdeck": "Pec deck", "m-lat": "Tirage vertical machine", "m-row": "Rowing assis", "m-pullup": "Tractions assistées", "m-shoulder": "Développé épaules", "m-lateral": "Élévations latérales", "m-curl": "Curl", "m-dips": "Dips assis", "m-crunch": "Crunch" },
  Jambes: { "m-press": "Presse à cuisses", "m-hack": "Hack squat", "m-legext": "Leg extension", "m-legcurl": "Leg curl assis", "m-legcurl2": "Leg curl allongé", "m-hip": "Hip thrust", "m-abad": "Abducteurs, adducteurs", "m-calf": "Mollets assis" },
  Libre: { poulie: "Poulies", halteres: "Haltères", banc: "Banc", barre: "Barre et disques", elastique: "Élastiques" },
  Cardio: { "c-velo": "Vélo", "c-elliptique": "Elliptique", "c-tapis": "Tapis" },
};
export const ALL_GEAR = Object.values(GEAR).flatMap((g) => Object.keys(g));
const NEED = { "chest-press": "m-chest", "dev-incline-halteres": "halteres banc", "dev-couche-halteres": "halteres banc", "dev-couche": "barre banc", "dev-incline-machine": "m-incline", "pec-deck": "m-pecdeck", "tirage-machine": "m-lat", "tractions-assistees": "m-pullup", "rowing-machine": "m-row", "rowing-appui": "halteres banc", "dev-epaules-machine": "m-shoulder", "dev-epaules-halteres": "halteres banc", "elev-machine": "m-lateral", "oiseau-machine": "m-pecdeck", "curl-machine": "m-curl", "triceps-machine": "m-dips", presse: "m-press", "presse-pieds-hauts": "m-press", "hack-squat": "m-hack", "leg-extension": "m-legext", "leg-curl-assis": "m-legcurl", "leg-curl-allonge": "m-legcurl2", "hip-thrust-machine": "m-hip", abducteurs: "m-abad", adducteurs: "m-abad", "mollets-assis": "m-calf", "mollets-presse": "m-press", "crunch-machine": "m-crunch", "ecarte-halteres": "halteres banc", "rowing-un-bras": "halteres banc", "rowing-barre": "barre", "oiseau-halteres": "halteres banc", "curl-barre": "barre", "rdl-barre": "barre" };
const BY_EQ = { poulie: "poulie", halteres: "halteres", elastique: "elastique", corps: "" }, ONE_HAND = ["goblet", "rowing-un-bras", "triceps-haltere"];
for (const e of EXERCISES) { e.gear = (NEED[e.id] ?? BY_EQ[e.eq]).split(" ").filter(Boolean); e.dual = e.eq === "halteres" && !ONE_HAND.includes(e.id); e.assist = e.id === "tractions-assistees"; e.free = e.eq === "corps" || e.eq === "elastique"; }
// Points de départ : chaque club est différent, la liste se corrige à la main
const SMALL = ["poulie", "m-press", "halteres", "banc", "barre", "c-velo"];
export const BRANDS = [["basic-fit", "Basic-Fit", ALL_GEAR], ["fitness-park", "Fitness Park", ALL_GEAR], ["orange-bleue", "L'Orange Bleue", ALL_GEAR], ["keepcool", "Keepcool", ALL_GEAR], ["on-air", "On Air", ALL_GEAR], ["neoness", "Neoness", ALL_GEAR], ["autre", "Autre enseigne", ALL_GEAR], ["communale", "Salle communale", SMALL], ["residence", "Résidence, hôtel, entreprise", ["halteres", "banc", "c-velo", "c-tapis"]], ["maison", "À la maison", ["halteres", "banc", "elastique"]], ["rien", "Sans matériel", []]].map(([id, name, gear]) => ({ id, name, gear }));
export const newGym = (b = "autre") => { const x = BRANDS.find((q) => q.id === b); return { id: "g" + Date.now().toString(36), brand: b, name: x.name, gear: [...x.gear], db: { min: 2, step: 2, max: 40 }, machines: {} }; };
export const EX = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
const it = (id, sets, min, max, rest) => ({ id, sets, min: min || EX[id].min, max: max || EX[id].max, rest: rest || EX[id].rest });
export const newItem = (id) => it(id, 3);
export const DEFAULT_PROGRAM = [
  { id: "ua", name: "Haut du corps A", items: [it("chest-press", 4), it("tirage-vertical", 4), it("dev-epaules-machine", 3), it("rowing-machine", 3), it("elev-poulie", 3), it("triceps-corde", 3), it("curl-poulie", 3)], cardio: { kind: "velo", min: 20 } },
  { id: "la", name: "Bas du corps A", items: [it("presse", 4), it("leg-curl-assis", 4), it("hip-thrust-machine", 3), it("leg-extension", 3), it("mollets-assis", 4), it("pallof", 3)], cardio: { kind: "velo", min: 20 } },
  { id: "ub", name: "Haut du corps B", items: [it("rowing-appui", 4), it("dev-incline-halteres", 4), it("tirage-neutre", 3), it("pec-deck", 3), it("oiseau-machine", 3), it("curl-marteau", 3), it("triceps-nuque", 3)], cardio: { kind: "elliptique", min: 25 } },
  { id: "lb", name: "Bas du corps B", items: [it("rdl-halteres", 3), it("presse-pieds-hauts", 4), it("leg-curl-allonge", 3), it("adducteurs", 3), it("abducteurs", 3), it("mollets-presse", 4), it("crunch-poulie", 3)], cardio: { kind: "velo", min: 20 } },
  { id: "hy", name: "Séance libre", items: [it("dev-incline-machine", 3), it("rowing-poulie", 3), it("presse", 3, 12, 15), it("elev-machine", 3), it("pallof", 3)], cardio: { kind: "elliptique", min: 30 } },
];
export const BEGINNER_PROGRAM = [
  { id: "da", name: "Corps entier A", items: [it("presse", 3, 10, 15), it("chest-press", 3, 10, 15), it("tirage-machine", 3, 10, 15), it("leg-curl-assis", 2, 12, 15), it("crunch-machine", 2)], cardio: { kind: "velo", min: 15 } },
  { id: "db", name: "Corps entier B", items: [it("leg-extension", 3), it("rowing-machine", 3, 10, 15), it("dev-epaules-machine", 2, 10, 15), it("hip-thrust-machine", 3, 10, 15), it("pallof", 2)], cardio: { kind: "elliptique", min: 15 } },
  { id: "dc", name: "Corps entier C", items: [it("presse", 3, 10, 15), it("dev-incline-machine", 3, 10, 15), it("tractions-assistees", 3, 8, 12), it("abducteurs", 2), it("mollets-assis", 2)], cardio: { kind: "velo", min: 15 } },
];
export const CARDIO = { velo: "Vélo", elliptique: "Elliptique", marche: "Marche" };
