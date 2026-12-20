// Codes d'accès signés. La clé privée ne vit que dans l'app de l'administrateur ; le code public de l'app ne contient
// que la clé publique, qui permet de vérifier un code mais pas d'en fabriquer. Tout se vérifie sur le téléphone, sans serveur.
// Code = initiales, numéro d'inscription, signature : TT-001.MEUCIQ… (le début seul sert à l'affichage).
const PUB = "BHKdD8HL4xNNDTtFkE2AKgWBN7rwyWu9RtS01Aep5ozIVhFGe4yVdh9hydvkYz5ZsvWl-Ou5KWuqxzAedkDDJDs",
  TEST_PUB = "BKTt_LxFHfFElxlNlvpi4I2ZKK1UorQ6l7NDLHTTI0z9tPmgTr-mnJow4ZIXV3x-PAYyuh92PQE5JRfH19zvblw"; // TEST_PUB : tests automatiques en local uniquement
export const BLOQUES = []; // numéros dont l'accès est retiré, par exemple [4, 9]
const ALG = { name: "ECDSA", namedCurve: "P-256" },
  SIG = { name: "ECDSA", hash: "SHA-256" },
  enc = (s) => new TextEncoder().encode(s);
const b64 = (u) =>
    btoa(String.fromCharCode(...u))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, ""),
  unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
let pub = null;
const pubKey = () =>
  (pub =
    pub ||
    crypto.subtle.importKey("raw", unb64(globalThis.location && location.hostname === "127.0.0.1" ? TEST_PUB : PUB), ALG, false, [
      "verify",
    ]));
const ascii = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[œŒ]/g, "oe")
    .replace(/[æÆ]/g, "ae")
    .toUpperCase();
export const nomValide = (s) => /^[A-Za-zÀ-ÖØ-öø-ÿœŒ][A-Za-zÀ-ÖØ-öø-ÿœŒ' \-]{0,39}$/.test(s);
export const initiales = (prenom, nom) => ascii(prenom).charAt(0) + ascii(nom).charAt(0);
export const court = (ini, num) => `${ini}-${String(num).padStart(3, "0")}`;
export async function signer(key, ini, num) {
  const c = court(ini, num);
  return `${c}.${b64(new Uint8Array(await crypto.subtle.sign(SIG, key, enc(c))))}`;
}
// Lit un code collé ou reçu par lien. null s'il est faux ou fabriqué.
export async function lireCode(txt) {
  const m = String(txt || "")
    .replace(/\s+/g, "")
    .match(/([A-Za-z]{2})-?(\d{3,5})\.([A-Za-z0-9_-]{80,90})/);
  if (!m || !(+m[2] > 0)) return null;
  const c = court(m[1].toUpperCase(), +m[2]);
  try {
    return (await crypto.subtle.verify(SIG, await pubKey(), unb64(m[3]), enc(c)))
      ? { code: `${c}.${m[3]}`, court: c, num: +m[2], ini: c.slice(0, 2) }
      : null;
  } catch {
    return null;
  }
}
// Clé d'administration, sous la forme FITCLE.… ; refusée si elle ne correspond pas à la clé publique de l'app
export const cleKey = (raw) => crypto.subtle.importKey("pkcs8", unb64(raw), ALG, false, ["sign"]);
export async function lireCle(txt) {
  const m = String(txt || "").match(/FITCLE\.([A-Za-z0-9_-]{100,400})/);
  if (!m) return null;
  try {
    const k = await cleKey(m[1]),
      s = await crypto.subtle.sign(SIG, k, enc("ok"));
    return (await crypto.subtle.verify(SIG, await pubKey(), s, enc("ok"))) ? m[1] : null;
  } catch {
    return null;
  }
}
