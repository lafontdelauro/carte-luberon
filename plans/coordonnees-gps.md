# Coordonnées GPS au double-clic

TERMINÉ (2026-12-16)

## Objectif
Au double-clic sur le terrain 3D : poser un marqueur et afficher ses coordonnées GPS (lat/lon) ; au clic sur un marqueur : proposer de le supprimer.

## Étapes
- [x] 1. Vérifier la conversion Lambert-93 (E/N) → lat/lon : tester une formule JS contre pyproj (mêmes points), erreur < 1 mm → proj4js 2.11.0 vendorisé, écart ~1e-13° (précision machine) sur grille 165 points + 5 points de contrôle
- [x] 2. Module `viewer/coordonnees.js` : double-clic → rayon vers le sol (marching analytique dans le MNT) → marqueur 3D + label coordonnées ; clic sur un marqueur → popup avec bouton Supprimer ; refus propre hors de la zone couverte
- [x] 3. Petit ajout dans `terrain3d.js` : exposer la hauteur monde yMonde(x,z) (pour poser le marqueur sur le relief sans dupliquer la formule)
- [x] 4. Brancher dans `rando.js` (init + maj des labels dans la boucle) et `rando.html` (script ?v=1, bumper rando.js en v10)
- [x] 5. Test navigateur : double-clic pose marqueur + coordonnées correctes (double-clic centre écran = 43.91469°N / 5.10405°E = ancre hôtel exacte ; conversion navigateur vs pyproj à 1e-13°), clic marqueur → Supprimer fonctionne, zéro erreur console, pas de conflit avec la rotation/orbit et le clavier
- [x] 6. Mettre à jour DOC.md + cocher les étapes

## Notes techniques
- E/N des données = EPSG:2154 (Lambert-93), confirmé dans telecharger_sentiers.py (pyproj EPSG:4326→2154).
- Convention monde : x = E−E0, z = −(N−N0) ; y = (alt−h0)×exag×facteur-disque.
- Pas de CDN : tout en local (règle de Jo).
- Bug corrigé en test : faute de frappe `hauteur` au lieu de `hauteure` dans `yMonde` (ReferenceError), corrigé avant les tests finaux.
- Refus hors zone : message clair dans un toast (« Hors de la zone couverte par le relief. » / « Aucun relief sous ce point (ciel). »).