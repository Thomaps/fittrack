# FitTrack

Web app personnelle : séances de musculation, repas et poids, utilisable hors ligne. Aucune donnée n'est envoyée sur un serveur, tout reste dans le navigateur du téléphone.

- `js/engine.js` : calculs (besoins, protéines, 1RM, double progression, dépense mesurée), testés par `npm test`
- `js/gym.js` : adaptation du programme au matériel de la salle
- `js/store.js` : stockage local IndexedDB, sauvegarde et restauration
- `js/view-*.js` : écrans
- `data/ciqual.json` : table Ciqual 2025 (Anses) réduite par `outils/ciqual.py`
- `sw.js` : mode hors ligne. Lancer `npm run maj` avant chaque mise en ligne

Essai en local : `npm start`, puis http://localhost:8080

Sources : Anses Ciqual 2025, Open Food Facts (ODbL), Compendium of Physical Activities 2024, zxing-wasm (MIT).

Schémas (`img/ex/ek*.webp`) : adaptés de [Everkinetic](https://github.com/everkinetic/data), CC BY-SA 4.0, convertis en niveaux de gris et recadrés, diffusés sous la même licence. Voir `outils/schemas.py`.
