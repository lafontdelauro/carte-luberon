# Carte touristique 3D — La Font de Lauro

**TERMINÉ** (2026-12-17) — toutes les étapes cochées, test visuel Jo : « ça rend bien ».
Hôtel vérifié OSM le 2026-12-17 : « La font de Lauro » existe bien comme nœud hôtel à Chemin de la Gaffe, Saumane-de-Vaucluse (43.919/5.102) — géocodage correct, pas de bug.

Objectif : recréer le site `carte qwen` (villages, marchés, itinéraires) dans un nouveau
dossier `Rando-app\carte-3d`, avec la carte plate du Luberon remplacée par le viewer
relief 3D existant (`../viewer/`), port 8767.

## Étapes

- [x] 1. Géocoder tous les lieux (12 villages + 10 villes de marché + Pont Julien + hôtel) via Nominatim (WGS84) + altitudes via open-meteo → produire `carte-3d/data-geo.js`
- [x] 2. Créer la page 3D : `carte-3d/index.html` + CSS, chargeant les modules du viewer (`../viewer/terrain3d.js`, `three.min.js`, `OrbitControls.js`, `navigation.js`, `proj4.min.js`) + `height.bin` via `../viewer/` — testé Playwright : relief chargé, canvas 1120×850, aucune erreur console/page (2026-12-17)
- [x] 3. Marqueurs 3D : villages (bleus), marchés hors zone (masqués + note), hôtel, points non-village (Pont Julien, Coustellet ⚑) — WGS84 → Lambert-93 via proj4 → T3D.monde, drapés sur le relief via hauteure() — testé : 13 marqueurs + 13 étiquettes ; décision 2026-12-17 : points hors disque 15 km = aucun marqueur 3D, juste le badge sidebar (vérifié : les 9 lieux hors zone restent découvrables via itinéraires/marchés)
- [x] 4. Itinéraires : segments droits entre waypoints, densifiés et drapés sur le relief (même sémantique que la carte plate actuelle) — testé : route1 « Luberon » 9 étapes tracée sur le relief (capture t2)
- [x] 5. Sidebar : sélecteur d'itinéraire (liste étapes + filtre villages), sélecteur de jour de marché (liste + masquage des villages), pré-sélection du jour courant, langue FR/EN (i18n.js adapté : clé « hors zone 3D ») — testé : passage EN↔FR complet (13 vérifs Playwright, badge hors zone traduit, listes et titres OK, 0 erreur JS) (2026-12-17)
- [x] 6. Copier la carte œnotouristique plate dans `carte-3d` (leaflet.js/css, data-oenotour*.js, carte-oenotour-web.jpg, polylineDecorator, carte-oenotour.js) + sélecteur de carte dans la sidebar — testé : 59 marqueurs / 59 entrées de liste, bascule 3D↔œno↔3D sans erreur (2026-12-17)
- [x] 7. Lanceur `lancer_carte3d.bat` (port 8767, racine Rando-app) — lanceur vérifié le 2026-12-17 (serveur démarré, index/height.bin/meta.json en HTTP 200, détection « port déjà occupé » testée) ; test visuel Jo : « ça rend bien » (2026-12-17)
- [x] 8. `DOC.md` du nouveau projet (`carte-3d\DOC.md` créé : rôle de chaque fichier, choix techniques) + `DOC.md` de Rando-app mis à jour (lancer_carte3d.bat + carte-3d\) (2026-12-17)