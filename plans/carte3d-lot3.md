# Lot 3 carte-3d (17/12/2026) — git + villes + hauteurs + lightbox + menu

TERMINÉ (sauf étape 7 : idées menu gauche en attente du choix de Jo)

Dernière étape en cours : 8. DOC.md ×2 + user.md fait — commit git final

## Objectif
Mettre le projet sous git, puis : hauteur max sous les étiquettes montagne, lightbox photo avec croix, grandes villes dans la zone, idées menu gauche.

## Étapes
- [x] 1. git init + .gitignore (gros binaires exclus) + commit d'état initial (98c2744)
- [x] 2. Vérifier haversine des 6 villes → les 6 sont DANS le disque (Avignon 23,9 / Cavaillon 10,5 / Carpentras 15,8 / Apt 24,2 / St-Rémy 26,1 / Orange 33,7 km)
- [x] 3. Ajouter les villes dans la zone au pipeline géocodage (geocode.py → data-geo.js) + affichage carte — correctif Orange : disque 34→35 km (meta.json rayon_px 3500 + RAYON_PX reconstruire_56km.py) ; tests 21/21 + 12/12
- [x] 4. Hauteur max sous chaque étiquette 🏔️ (data-reliefs.js → marqueurs3d.js + style) — test 7/7 (FR espace / EN virgule, bascule langue OK)
- [x] 5. Lightbox image avec croix de fermeture (galerie fiche3d.js + CSS + i18n) — test_lightbox.py 12/12, 0 erreur JS ; pas de popup ; cache-busters v=8/v=6/v=3
- [x] 6. Tests headless : test_lightbox 12/12 + test_villes 21/21 + test_fiche_plus 26/26 + test_reliefs 7/7 + _test_34km 12/12 — tout OK, 0 erreur JS
- [ ] 7. Idées menu gauche proposées à Jo (attente de son choix)
- [x] 8. DOC.md ×2 (carte-3d + racine) + user.md mis à jour ; récap final livré ; commit git du lot