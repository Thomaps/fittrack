/** @OnlyCurrentDoc */
// Inscriptions FitTrack. Script rattaché à une feuille Google : il n'a accès qu'à cette feuille, pas aux autres.
// 1. Créer une feuille Google, puis Extensions > Apps Script, et coller ce fichier.
// 2. Lancer "installer" une fois : prépare la feuille et le code d'invitation (onglet Réglages).
// 3. Déployer > Nouveau déploiement > Application Web, exécuter en tant que : moi, accès : tout le monde.
// La feuille reste privée. Colonne Statut : écrire "bloqué" retire l'accès à une personne.
var LETTRES = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sans I, L, O, 0, 1

function installer() {
  var f = SpreadsheetApp.getActiveSpreadsheet(); if (f.getSheetByName("Inscrits")) return Logger.log("Déjà installé");
  f.rename("FitTrack inscriptions"); var l = f.getSheets()[0]; l.setName("Inscrits"); l.appendRow(["Numéro", "Prénom", "Nom", "Code", "Inscrit le", "Statut"]); l.setFrozenRows(1);
  var r = f.insertSheet("Réglages"); r.appendRow(["Code d'invitation", "FIT-" + hasard(6)]); r.appendRow(["Dernier numéro", 0]); Logger.log("Installé");
}
function hasard(n) { var o = "", h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid()); for (var i = 0; i < n; i++) o += LETTRES.charAt((h[i] + 256) % 256 % LETTRES.length); return o; }
function propre(s) { return String(s || "").trim().replace(/\s+/g, " "); }
function sansAccent(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[œŒ]/g, "oe").replace(/[æÆ]/g, "ae").toUpperCase(); }
function nomValide(s) { return /^[A-Za-zÀ-ÖØ-öø-ÿœŒ][A-Za-zÀ-ÖØ-öø-ÿœŒ' \-]{0,39}$/.test(s); }
function egal(a, b) { return sansAccent(propre(a)).replace(/[^A-Z0-9]/g, "") === sansAccent(propre(b)).replace(/[^A-Z0-9]/g, ""); }
function rep(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  var d; try { d = JSON.parse(e.postData.contents); } catch (x) { return rep({ ok: false, raison: "demande" }); }
  // Frein contre les essais au hasard : 40 échecs par tranche de 10 minutes, toutes personnes confondues
  var cache = CacheService.getScriptCache(), ko = Number(cache.get("ko") || 0); if (ko >= 40) return rep({ ok: false, raison: "attente" });
  var verrou = LockService.getScriptLock(); try { verrou.waitLock(15000); } catch (x) { return rep({ ok: false, raison: "attente" }); }
  try { var r = traiter(d); if (!r.ok && (r.raison === "invitation" || r.raison === "code")) cache.put("ko", String(ko + 1), 600); return rep(r); } finally { verrou.releaseLock(); }
}
function traiter(d) {
  var f = SpreadsheetApp.getActiveSpreadsheet(), l = f.getSheetByName("Inscrits"), reg = f.getSheetByName("Réglages"), v = l.getDataRange().getValues();
  if (d.action === "inscrire") {
    var p = propre(d.prenom), n = propre(d.nom), inv = propre(reg.getRange(1, 2).getValue()); if (inv && !egal(inv, d.invitation)) return { ok: false, raison: "invitation" }; if (!nomValide(p) || !nomValide(n)) return { ok: false, raison: "nom" };
    for (var i = 1; i < v.length; i++) if (egal(v[i][1], p) && egal(v[i][2], n)) return { ok: false, raison: "existe" };
    var num = Number(reg.getRange(2, 2).getValue()) + 1, code = sansAccent(p).charAt(0) + sansAccent(n).charAt(0) + "-" + ("00" + num).slice(-Math.max(3, String(num).length)) + "-" + hasard(4); // le numéro n'est jamais réattribué
    reg.getRange(2, 2).setValue(num); l.appendRow([num, p, n, code, new Date(), "actif"]); return { ok: true, code: code, prenom: p, numero: num };
  }
  for (var k = 1; k < v.length; k++) if (d.code && egal(v[k][3], d.code)) {
    if (d.action === "supprimer") { l.deleteRow(k + 1); return { ok: true }; }
    if (String(v[k][5]).toLowerCase().indexOf("bloq") === 0) return { ok: false, raison: "bloque" }; return { ok: true, code: v[k][3], prenom: v[k][1], numero: v[k][0] };
  }
  return { ok: false, raison: "code" };
}
