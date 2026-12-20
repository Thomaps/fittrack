// Le fichier des codes. Tout se passe dans l'app, sans serveur ni service externe.
// Code = initiales, numéro d'inscription, puis 4 caractères de contrôle : MD-002-K7QM.
const SEL = "FitTrack/inscriptions/2026/qV7mZ2", LETTRES = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sans I, L, O, 0, 1
export const BLOQUES = []; // numéros dont l'accès est retiré, par exemple [4, 9]
const ascii = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[œŒ]/g, "oe").replace(/[æÆ]/g, "ae").toUpperCase();
export const nomValide = (s) => /^[A-Za-zÀ-ÖØ-öø-ÿœŒ][A-Za-zÀ-ÖØ-öø-ÿœŒ' \-]{0,39}$/.test(s);
export const initiales = (prenom, nom) => ascii(prenom).charAt(0) + ascii(nom).charAt(0);
export async function codePour(ini, num) {
  const base = `${ini}-${String(num).padStart(3, "0")}`, h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(SEL + base)));
  return `${base}-${[...h.slice(0, 4)].map((b) => LETTRES[b % LETTRES.length]).join("")}`;
}
// Lit un code saisi à la main (casse, espaces et tirets libres). null s'il est faux.
export async function lireCode(txt) {
  const m = ascii(txt).replace(/[^A-Z0-9]/g, "").match(/^([A-Z]{2})(\d{3,5})([A-Z2-9]{4})$/); if (!m) return null;
  const num = Number(m[2]), code = await codePour(m[1], num); return num > 0 && code.endsWith("-" + m[3]) ? { code, num, ini: m[1] } : null;
}
