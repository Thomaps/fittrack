import test from "node:test";
import assert from "node:assert/strict";
globalThis.location = { hostname: "127.0.0.1" }; // clé publique de test ; la clé privée de test n'est pas dans l'app
const { signer, lireCode, lireCle, cleKey, initiales, nomValide } = await import("../js/codes.js");
const TEST =
  "FITCLE.MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgN5HJE1erxH3U4c1taFAF-7bg_-rqv6W0fF40esNqKfKhRANCAASk7fy8RR3xRJcZTZb6YuCNmSitVKK0OpezQyx00yNM_bT5oE6_ppyaMOGSF1d8fjwGMrofdj0BOSUXx9fc725c";
test("codes signés : vérifiables, impossibles à fabriquer", async () => {
  assert.equal(initiales("Émile", "durand"), "ED");
  const raw = await lireCle("blabla " + TEST);
  assert.ok(raw);
  const k = await cleKey(raw),
    c = await signer(k, "ED", 12);
  assert.match(c, /^ED-012\.[A-Za-z0-9_-]{86}$/);
  const r = await lireCode("  " + c + " ");
  assert.equal(r.num, 12);
  assert.equal(r.ini, "ED");
  const sig = c.split(".")[1];
  for (const x of ["", "ED-012", "ED-013." + sig, "AD-012." + sig, "ED-012." + sig.slice(0, -2) + "AA", "<b>", null])
    assert.equal(await lireCode(x), null, String(x));
  const faux = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
  assert.equal(await lireCode(await signer(faux.privateKey, "ED", 12)), null);
  assert.equal(await lireCle("FITCLE." + Buffer.from(await crypto.subtle.exportKey("pkcs8", faux.privateKey)).toString("base64url")), null);
  for (const n of ["=1+1", "<b>", "A1", ""]) assert.equal(nomValide(n), false);
});
