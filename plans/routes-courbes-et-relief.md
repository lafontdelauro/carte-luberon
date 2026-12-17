# Rando-app : routes qui courbent VRAIMENT + relief respecté

**TERMINÉ** (2026-12-16)

**Objectif :** corriger les deux plaintes de Jo sur la couche routes/chemins :
(1) « tout droit » → le downloader (`ech_route`) ré-échantillonnait TOUTES les
voies de <160 m à 2 points (pas 80 m) → lignes droites ; la vraie géométrie OSM
(6-9 nœuds) était jetée. (2) « ne respecte pas le relief » → avec 2 points/voie,
la corde entre les deux extrémités traverse les collines ou flotte au-dessus des
vallées.

## Étapes

- [x] Diagnostiquer : `ech_route` donne exactement `max(int(long/80)+1, 2)` points → toutes les voies <160 m = 2 points ; médiane longueur 146 m, 8 067 voies à 2 pts confirmées dans routes.js
- [x] Corriger `ech_route` : si la voie a déjà ≤60 nœuds OSM, les CONSERVER tous (géométrie réelle), sinon sous-échantillonner comme avant
- [x] Re-télécharger routes seules (script temporaire) → vérifier dans routes.js que les voies à 2 pts ont diminué
      → 8 067 (52 %) → 1 531 (9 %) ; médiane 8 pts/voie ; routes.js 7,8 Mo
- [x] terrain3d.js : exposer `hauteure(E, N)` (altitude MNT à un point GPS)
- [x] rando.js : `densifie()` dans majRoutes — insère un point tous les 50 m le long de chaque segment, altitude relevée au MNT → la ligne suit le relief
- [x] rando.html : bumper les ?v (terrain3d v3, rando v7, routes v2)
- [x] Tester en navigateur : courbes horizontales, tracé qui suit le relief, temps de construction acceptable, cases Routes/Chemins OK, zéro erreur console
      → 323 274 sommets routes seules / 921 002 les deux couches / 0 rien ; construction 126 ms ;
      écart y vs MNT : moyenne 0,25 unité monde (le tracé colle au relief) ; console vide
- [x] Mettre à jour DOC.md + cocher ce plan