// Exercices disponibles dans une salle type Basic-Fit. m : mouvement (sert au remplacement), j : articulations sollicitées.
export const MUSCLES = { pecs: "Pectoraux", dos: "Dos", epaules: "Épaules", biceps: "Biceps", triceps: "Triceps", quadris: "Quadriceps", ischios: "Ischio-jambiers", fessiers: "Fessiers", mollets: "Mollets", abdos: "Abdos", adducteurs: "Adducteurs" };
export const JOINTS = { genoux: "Genoux", lombaires: "Lombaires", epaules: "Épaules", coudes: "Coudes", poignets: "Poignets" };
export const EQUIP = { machine: "Machine guidée", poulie: "Poulie", halteres: "Haltères", banc: "Barre ou banc", corps: "Poids du corps" };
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
];
export const EX = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
const it = (id, sets, min, max, rest) => ({ id, sets, min: min || EX[id].min, max: max || EX[id].max, rest: rest || EX[id].rest, inc: EX[id].inc });
export const newItem = (id) => it(id, 3);
export const DEFAULT_PROGRAM = [
  { id: "ua", name: "Upper A", items: [it("chest-press", 4), it("tirage-vertical", 4), it("dev-epaules-machine", 3), it("rowing-machine", 3), it("elev-poulie", 3), it("triceps-corde", 3), it("curl-poulie", 3)], cardio: { kind: "velo", min: 20 } },
  { id: "la", name: "Lower A", items: [it("presse", 4), it("leg-curl-assis", 4), it("hip-thrust-machine", 3), it("leg-extension", 3), it("mollets-assis", 4), it("pallof", 3)], cardio: { kind: "velo", min: 20 } },
  { id: "ub", name: "Upper B", items: [it("rowing-appui", 4), it("dev-incline-halteres", 4), it("tirage-neutre", 3), it("pec-deck", 3), it("oiseau-machine", 3), it("curl-marteau", 3), it("triceps-nuque", 3)], cardio: { kind: "elliptique", min: 25 } },
  { id: "lb", name: "Lower B", items: [it("rdl-halteres", 3), it("presse-pieds-hauts", 4), it("leg-curl-allonge", 3), it("adducteurs", 3), it("abducteurs", 3), it("mollets-presse", 4), it("crunch-poulie", 3)], cardio: { kind: "velo", min: 20 } },
  { id: "hy", name: "Jour 5 libre", items: [it("dev-incline-machine", 3), it("rowing-poulie", 3), it("presse", 3, 12, 15), it("elev-machine", 3), it("pallof", 3)], cardio: { kind: "elliptique", min: 30 } },
];
export const CARDIO = { velo: "Vélo", elliptique: "Elliptique", marche: "Marche inclinée" };
