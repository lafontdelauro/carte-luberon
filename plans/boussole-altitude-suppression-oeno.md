# Boussole + altitude caméra, suppression de l'œnotourisme

**TERMINÉ** (2026-12-17)

## Objectif
Ajouter une boussole en haut à droite de la page carte-3d avec l'altitude de la caméra juste en dessous, et supprimer définitivement la partie œnotourisme (demandé par Jo le 17/12/2026 : « tout effacer définitivement », altitude = celle de la caméra elle-même).

## Étapes
- [x] 1. Plan créé (ce fichier)
- [x] 2. index.html : retiré tout l'œno (leaflet.css/js, sélecteur « Carte : », #sidebar-oeno, lien dlOeno, #map-oeno, scripts œno) + ajouté le HUD boussole/altitude dans #map + bumpé les ?v= (carte3d.js v3, i18n.js v2, style.css v2)
- [x] 3. carte3d.js : supprimé switchMap() + le test « carte masquée » de boucle() ; ajouté majHud() (azimut = atan2(dx,-dz) cam→target, rotation cadran = -azimut ; altitude = T3D.h0 + cam.y / T3D.exag) appelé dans boucle()
- [x] 4. i18n.js : retiré les clés œno (fr+en), retiré hotelPopupHtml(), nettoyé refreshLangPanels() ; ajouté compassTip/altTip/cardWest (O↔W)
- [x] 5. style.css : retiré #map-oeno et tout le bloc .oeno-* ; retiré #mapSelect des sélecteurs partagés ; ajouté les styles #hud/#boussole/#hud-alt (fichier 467 → 354 lignes)
- [x] 6. Supprimés définitivement : data-oenotour.js, data-oenotour-coords.js, carte-oenotour.js, carte-oenotour.jpg, carte-oenotour-web.jpg, leaflet.js, leaflet.css
- [x] 7. Tests : _test_34km.py 12/12 OK (pages :8767 et :8766, 0 erreur console) + test HUD dédié OK (cadran rotate(180°) vers le sud / rotate(0°) vers le nord, altitude 3 741 m qui suit la caméra, O→W en anglais, capture visuelle conforme)
- [x] 8. Docs à jour : carte-3d\DOC.md, Rando-app\DOC.md, user.md

## Notes techniques
- Monde T3D : x = est, z = -nord, y = (alt - h0) × exag × facteur(x,z). Altitude caméra réelle = h0 + y/exag (facteur = 1 à l'intérieur du disque ; on l'ignore volontairement pour rester fini près du bord).
- T3D expose h0 et exag (getters). exag par défaut = 3.
- Azimut depuis le nord : atan2(dx, -dz) avec (dx,dz) = direction caméra→cible ; rotation CSS du cadran = -azimut. Validé en test.
- Leaflet + i18n ne étaient chargés que par carte-3d/index.html → suppression sans risque pour la page rando :8766 (tests le confirment).
- carte_luberon.jpg et « plan luberon.pdf » conservés (pas de l'œno, bouton dlPlan conservé).
- Commentaire obsolète dans data.js corrigé (référence à carte-oenotour.js).
- Projet hors git : suppression définitive acceptée en connaissance de cause par Jo.