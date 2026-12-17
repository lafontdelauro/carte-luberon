# Étiquettes « grands reliefs » sur la carte touristique 3D

**Objectif** : afficher au-dessus du relief 3D une étiquette pour Mont Ventoux, Monts de Vaucluse, Le Luberon, Les Alpilles.

**Dernière étape en cours** : TERMINÉ (2026-12-17)

## Étapes

- [x] 1. Trouver les coordonnées WGS84 des 4 reliefs (Nominatim + altitudes open-meteo) — ancrages figés et vérifiés par reverse-geocoding : Ventoux 44.1740/5.2784 (1899 m, DANS le disque 34 km à 31,7 km), Luberon 43.98/5.49 (1205 m, crête Lagarde-d'Apt), Monts de Vaucluse 43.95/5.15 (653 m), Alpilles 43.76/4.86 (377 m, dans le disque).
- [x] 2. Créer `carte-3d/data-reliefs.js` (fichier data dédié, pas data-geo.js qui est généré)
- [x] 3. Brancher GEO_RELIEFS dans geo3d.js (buildGeoByName) — guardé par `if (window.GEO_RELIEFS)`, isVillage: false
- [x] 4. Ajouter `creerEtiquetteRelief()` dans marqueurs3d.js (étiquette seule, pas de cône ; décalage par marqueur via userData.dyLbl ; rôle « relief » jamais masqué)
- [x] 5. Créer les 4 étiquettes au démarrage dans carte3d.js (dyLbl = 120 unités monde)
- [x] 6. Style `.lbl-relief` dans style.css + script dans index.html (cache-busters : style v=3, geo3d v=2, marqueurs3d v=2, carte3d v=4)
- [x] 7. Test headless Playwright (positions, 0 erreur console, capture) — 11/11 OK le 2026-12-17 (`_test_relief.py` : 4 étiquettes projetées, rôles relief jamais masqués, FR/EN OK, régression villages OK, 0 erreur console)
- [x] 8. Docs : DOC.md (carte-3d + Rando-app) mis à jour, plan complété ; user.md mis à jour (ligne carte-3d) ; rien à corriger sur la note Ventoux : user.md dit déjà correctement que le disque 34 km inclut le vrai sommet

**TERMINÉ** (2026-12-17) : 4 étiquettes 🏔️ affichées, testées en headless, documentées. Reste le test visuel de Jo.

## Notes techniques

- Convention monde T3D : x = est, z = −nord, y = (alt − h0) × exag × facteur(x,z) ; exag = 3 ; disque 34 km centré hôtel.
- Les 4 reliefs sont DANS le disque 34 km (vérifié par scan open-meteo) → étiquettes posées sur le terrain réel, aucun cas spécial « Ventoux en vol ».
- Le point 44.5583/5.6847 (ancienne note « Ventoux hors disque ») ne culmine qu'à 886 m : ce n'est pas le sommet, la note était fausse.
- Ne pas éditer data-geo.js (généré par geocode.py) → nouveau fichier data-reliefs.js écrit à la main.
- Pas de contrôle d'exagération dans carte-3d (exag figé à 3) → positions calculées une seule fois, OK.