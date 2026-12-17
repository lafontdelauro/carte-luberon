# Carte 3D : 3 améliorations des fiches villages (choix de Jo le 2026-12-17)

**TERMINÉ** (2026-12-17) — toutes les étapes cochées et testées.

## Objectif
Ajouter à la carte touristique 3D (carte-3d, port 8767) : 1) bouton « Y aller » (itinéraire Google Maps depuis l'hôtel) dans chaque fiche, 2) vol caméra vers le village quand on clique son étiquette (comme les étapes de la sidebar), 3) galerie de 3-4 photos dans la fiche (API Wikipedia, sans clé).

## Étapes
- [x] Créer ce plan
- [x] Vol caméra au clic étiquette : réutiliser/exposer la fonction de vol existante (panneaux3d.js `volerVersEtape` ou équivalent) depuis fiche3d.js, sans dupliquer la logique
- [x] Bouton « Y aller » : lien `google.com/maps/dir/?api=1&origin=hôtel&destination=village` dans la fiche (coordonnées via geoByName, hôtel = alias existant)
- [x] Galerie photos : sondage API (media-list ou images+imageinfo), puis affichage 3-4 vignettes 330px dans la fiche, clic = ouverture de l'image dans un onglet
- [x] Test headless Playwright étendu (vol caméra, lien Y aller, galerie) + régressions (test_clic_etapes, test_relief, test_fiche)
  - `test_fiche_plus.py` 26/26 OK, `test_fiche.py` 21/21 OK, `test_clic_etapes.py` 11/11 OK, `test_relief.py` 11/11 OK (tous relancés le 2026-12-17, état final).
  - Diagnostic de l'échec `test_clic_etapes` (clic route2 « Hôtel ») : pas un bug d'appli — sous SwiftShader (~2 fps) les contrôles d'actionabilité Playwright dépassaient le timeout par défaut de 30 s (le hang changeait de poste à chaque run : « scheduled navigations », puis « scrolling into view »). Prouvé par : hit-test OK (l'étiquette est bien au point de clic), clic JS direct = caméra bouge, clic Playwright avec timeout 60 s = OK et clic reçu par la page. Correction : timeout 90 s sur les clics du test (même logique que les autres tests de la carte). L'appli n'a pas été modifiée pour ça.

## Fichiers modifiés (récapitulatif final)
- `carte-3d\fiche3d.js` (nouveau module, ~240 l.) : fiches + bouton Y aller + vol caméra au clic étiquette + galerie photos.
- `carte-3d\i18n.js` : clés `ficheYAller`, `fichePhotos` (FR/EN).
- `carte-3d\style.css` : styles galerie/bouton Y aller.
- `carte-3d\index.html` : cache-busters `style.css?v=6`, `i18n.js?v=4`, `fiche3d.js?v=2`.
- Doc : `carte-3d\DOC.md`, `DOC.md` racine, `user.md`.