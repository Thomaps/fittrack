import test from "node:test"; import assert from "node:assert/strict"; import { codePour, lireCode, initiales, nomValide } from "../js/codes.js";
test("codes : initiales, numéro, contrôle", async () => {
  assert.equal(initiales("Émile", "durand"), "ED"); assert.equal(initiales("Jean-Marie", "Le Goff"), "JL"); const c = await codePour("ED", 12); assert.match(c, /^ED-012-[A-Z2-9]{4}$/); assert.equal((await lireCode(c)).num, 12); assert.equal((await lireCode(c.toLowerCase().replace(/-/g, " "))).code, c);
  for (const x of ["", "ED-012", "ED-013-" + c.slice(-4), "AD-012-" + c.slice(-4), "<b>", null]) assert.equal(await lireCode(x), null, String(x)); assert.match(await codePour("AB", 1234), /^AB-1234-/); assert.equal((await lireCode(await codePour("AB", 1234))).num, 1234);
  for (const n of ["=1+1", "<b>", "A1", ""]) assert.equal(nomValide(n), false); assert.equal(nomValide("D'Hondt"), true);
});
