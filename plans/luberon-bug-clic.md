# Luberon mal placé + clic sur les villes des parcours

Dernière étape en cours : TERMINÉ côté code — reste la validation visuelle de Jo.

## Objectif
1. Déplacer l'étiquette « Le Luberon » côté Robion / Oppède / Le Vieux / Lacoste / Bonnieux (partie ouest de la crête, au-dessus du Luberon).
2. Rendre cliquables les noms des villes de la liste d'un parcours (sidebar) : clic → la caméra vole vers le village.

## Étapes
- [x] Créer ce plan
- [x] Trouver le nouvel ancrage « Le Luberon » (scan open-meteo de la crête ouest + reverse geocoding pour confirmer la commune)
      → ancrage retenu 43.8000/5.2100 (669 m, commune Ménerbes) : la crête du Luberon ouest passe le long de 43.80-43.81 ; au sud de 43.79 le terrain retombe (185-381 m) ; reverse geocoding confirme Ménerbes/Lacoste/Oppède autour.
- [x] Mettre à jour data-reliefs.js (nouvel ancrage + commentaire d'en-tête) + bumper le cache (data-reliefs.js ?v=2 dans index.html)
- [x] Diagnostiquer le clic : confirmé que buildRouteList3D() ne générait aucun handler (HTML en string, innerHTML remplacé à chaque itinéraire)
- [x] Coder le clic : classe `.etape-clicable` + `data-nom` sur les étapes dont geoByName a les coordonnées ; délégation d'événement une seule fois sur #route-info (survit aux remplacements innerHTML) ; `volerVersEtape(nom)` → vol caméra 1,2 s vers l'étape ; CSS curseur pointer + hover dans style.css
- [x] Bumper le cache de panneaux3d.js (?v=2) + style.css (?v=4)
- [x] Test headless Playwright : test_relief.py 11/11 OK (étiquette Luberon projetée, 4 reliefs visibles, 0 erreur console) + test_clic_etapes.py 11/11 OK (11 étapes route1 cliquables, clic Ménerbes → caméra atterrit exactement sur l'étape, délégation survit au changement route1→route2, 0 erreur console)
      → NB test : le rendu headless SwiftShader tourne à ~2 fps, le vol de 1,2 s ne se complète pas en 2,5 s d'attente ; le test force la complétion (vol.t = 1.0 + boucle()).
- [x] Capture visuelle (test_relief_carte3d.png : étiquette « Le Luberon » au-dessus de la crête marron, en bas à droite de la vue par défaut orientée nord)
- [ ] Validation par Jo du placement (il ouvre http://localhost:8767/carte-3d/ et tourne la vue vers le sud)
- [x] Mettre à jour DOC.md (carte-3d + Rando-app), user.md, plan (TERMINÉ)

TERMINÉ (sauf validation visuelle de Jo)