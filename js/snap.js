// Photo du repas analysée par le serveur FitTrack (Worker Cloudflare personnel).
// La photo est réduite sur le téléphone, part en HTTPS, n'est jamais enregistrée : ni ici, ni là-bas.
import { S } from "./store.js";

const COTE = 1024; // assez pour reconnaître une assiette, 5 à 10 fois plus léger qu'une photo brute

async function reduire(file) {
  const bmp = await createImageBitmap(file); // l'orientation de l'appareil photo est appliquée
  const k = Math.min(1, COTE / Math.max(bmp.width, bmp.height)),
    c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const url = c.toDataURL("image/jpeg", 0.8);
  c.width = c.height = 0; // libère la mémoire tout de suite
  return url;
}

export const pret = () => !!(S.settings.srvUrl && S.settings.srvKey);
const base = () => S.settings.srvUrl.trim().replace(/\/+$/, "");

async function appel(chemin, corps) {
  if (!pret()) throw new Error("Renseigne l'adresse et la clé du serveur photo dans Réglages, Analyse photo.");
  if (!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.workers\.dev$/i.test(base()))
    throw new Error("L'adresse du serveur doit finir par .workers.dev et commencer par https://");
  const ctl = new AbortController(),
    t = setTimeout(() => ctl.abort(), 60000);
  try {
    const r = await fetch(base() + chemin, {
      method: corps ? "POST" : "GET",
      headers: { Authorization: "Bearer " + S.settings.srvKey, ...(corps ? { "Content-Type": "application/json" } : {}) },
      body: corps ? JSON.stringify(corps) : undefined,
      signal: ctl.signal,
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    const txt = await r.text();
    if (r.status === 401) throw new Error("Clé refusée par le serveur. Vérifie-la dans Réglages.");
    if (r.status === 429) throw new Error("Quota gratuit du jour atteint. Réessaie demain ou passe par la page Claude.");
    if (r.status === 403) throw new Error("Le serveur refuse cette app. Vérifie l'adresse du site dans le code du serveur.");
    if (!r.ok) {
      let m = "";
      try {
        m = JSON.parse(txt).erreur || "";
      } catch {
        /* réponse non JSON */
      }
      throw new Error(`Le serveur n'a pas pu répondre (${r.status}${m ? " : " + m : ""}).`);
    }
    return txt;
  } catch (e) {
    if (e.name === "AbortError") throw new Error("Pas de réponse du serveur en 60 secondes. Réessaie.");
    if (e instanceof TypeError) throw new Error("Serveur injoignable. Vérifie ta connexion et l'adresse.");
    throw e;
  } finally {
    clearTimeout(t);
  }
}

export async function analyser(file, note = "") {
  let image = await reduire(file);
  try {
    return await appel("/repas", { image, note: String(note || "").slice(0, 200) });
  } finally {
    image = null;
  }
}
export const tester = () => appel("/etat");
// Repas envoyés par Claude via le connecteur : remis une fois puis effacés du serveur
export const boite = async () => JSON.parse(await appel("/boite", {})).repas || [];
// Adresse du connecteur Claude : le jeton est dérivé de la clé, la clé ne sort jamais du téléphone
export async function connecteur() {
  if (!pret()) return "";
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("fittrack-mcp:" + S.settings.srvKey)));
  return base() + "/mcp/" + [...h.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const texte = (t) => appel("/texte", { texte: String(t || "").slice(0, 1500) });
// Clé aléatoire de 32 octets, générée sur le téléphone
export const nouvelleCle = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
