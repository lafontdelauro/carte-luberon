# Publier la carte 3D sur GitHub Pages (lafontdelauro.github.io/carte-luberon)

TERMINÉ (2026-12-18) — en ligne : https://lafontdelauro.github.io/carte-luberon/ (carte 3D, height.bin servi : 200 / 95 220 000 o)

Objectif : la page en ligne https://lafontdelauro.github.io/carte-luberon/ affiche la carte 3D actuelle (en remplaçant l'ancienne carte 2D œnotourisme déjà en ligne), avec le relief height.bin inclus dans le dépôt.

Choix de Jo (18/12/2026) : remplacer le contenu du dépôt GitHub existant ; inclure viewer/height.bin (95 Mo) ; carte à la racine du dépôt (option 2) pour que l'URL s'arrête exactement à /carte-luberon/.

## Étapes

- [x] 1. Inventaire : repérer toutes les références aux chemins `carte-3d/` et `../viewer/` (bat, html, js, py, doc)
- [x] 2. Déplacer le contenu de carte-3d/ vers la racine du projet (git mv)
- [x] 3. Corriger les chemins dans le code (index.html, carte3d.js, lanceur .bat, geocode.py si besoin)
- [x] 4. Fusionner les deux DOC.md en un seul à la racine
- [x] 5. .gitignore : inclure viewer/height.bin ; ajouter .nojekyll
- [x] 6. Test local : carte 3D se charge sur http://localhost:8767/ (relief OK, pas d'erreur console) + rando :8766 toujours OK — 12/12 OK (_test_34km.py)
- [x] 7. Commit, renommage branche master → main, ajout du remote origin — commit 419f3fa
- [x] 8. Push vers GitHub (connexion Jo via fenêtre navigateur) — force push accepté par Jo — f23a090...419f3fa main -> main (forced update)
- [x] 9. Vérifier la page en ligne https://lafontdelauro.github.io/carte-luberon/ — 200, titre « Carte 3D du Luberon », height.bin 200/95,2 Mo, meta.json 200
- [x] 10. Mettre à jour DOC.md racine + user.md + ce plan (TERMINÉ)

## Notes

- Le dépôt GitHub `lafontdelauro/carte-luberon` existe déjà (branche main, 1 commit, ancienne carte 2D Leaflet avec œnotourisme) — Jo a validé le remplacement.
- height.bin = 95 220 000 octets = 90,8 Mio < limite GitHub 100 Mio/fichier. Avertissement GitHub attendu au push, normal.
- Exclus du git (inchangé) : viewer/height_*.backup.bin, viewer/mnt_hd/, viewer/routes.js, __pycache__/, *.pyc.
- gh CLI absent → push en HTTPS avec le gestionnaire d'identifiants Git (fenêtre navigateur au premier push).