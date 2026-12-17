# Rando-app : label « Monts de Vaucluse » + suppression de la couche routes/chemins

**TERMINÉ (2026-12-16)**

**Objectif :** (1) corriger le label du groupe nord — Jo avait demandé « Monts de
Vaucluse », l'outil affichait « Mont Ventoux » (montagne célèbre à ~30 km, hors du
disque 15 km — erreur de nommage de ma part) ; (2) supprimer la couche routes/chemins
sur demande de Jo (option « efface toutes les routes et chemins »).

**Pourquoi la suppression plutôt que « comme les randos » :** la couche routes contient
15 425 voies OSM (tout le réseau : chaque chemin agricole, chaque rue de village).
Aucun lissage ne peut la rendre visuelle comparable aux 268 sentiers triés — la densité
EST la donnée. Suppression = outil plus propre (ce que Jo veut). routes.js reste sur
disque + le downloader continue de le régénérer → réactivation possible en 5 min si
demande ultérieure.

## Étapes

- [x] Corriger le label « Mont Ventoux » → « Monts de Vaucluse » (liste.js ×3, rando.html bouton, commentaires) — aussi corrigé dans telecharger_sentiers.py (commentaire + print)
- [x] Supprimer la couche routes/chemins : rando.html (2 cases + script routes.js), rando.js (majRoutes, densifie, lissaChaikin, HWY_CHEMIN, handlers onchange, appel initial) — grep : zéro référence restante
- [x] Bumper les ?v (rando v8, liste v7)
- [x] Tester en navigateur : bouton « Monts de Vaucluse », titre de groupe « Monts de Vaucluse (162) », plus de cases Routes/Chemins, bascule groupe 268↔106 sentiers OK, recherche « luberon » OK, sélection + profil altitude OK, zéro erreur console
- [x] Mettre à jour DOC.md + cocher ce plan