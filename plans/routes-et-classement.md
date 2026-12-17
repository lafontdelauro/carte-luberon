# Rando-app : case « routes et chemins » + classement des sentiers + marqueur hôtel

**TERMINÉ** — toutes les étapes cochées et testées en navigateur (Edge, zéro erreur console) le 2026-12-16.

**Objectif :** une case à cocher affiche/masque les routes et chemins (couche séparée
téléchargée depuis Overpass), la liste des sentiers est classée en deux groupes :
« Mont Ventoux » ( nord de l'hôtel ) et « Luberon » ( sud ), et un vrai marqueur 3D
(épinglon + anneau pulsant au sol + faisceau lumineux) remplace la simple boule rouge.

## Étapes

- [x] Analyser les 268 sentiers (centroïdes E/N, altitudes, noms) pour fixer la ligne de séparation → décision : centroïde au nord de l'hôtel (dN>0) = « Mont Ventoux » (162), au sud = « Luberon » (106). Pas de vide naturel entre les deux, la règle la plus simple à expliquer gagne.
- [x] Modifier `telecharger_sentiers.py` : 2e requête Overpass (ways highway) + champ `massif` par sentier + sortie routes.js → testé : 268 sentiers (162 V / 106 L), routes.js 3,6 Mo (6586 routes + 8838 chemins)
- [x] Relancer le téléchargement et vérifier (taille, nb routes, répartition des groupes) → 162/106 conforme à l'analyse, altitudes 32–680 m plausibles
- [x] Modifier le viewer : case « Routes et chemins » + couche routes + liste groupée en 2 sections → testé (15 424 voies affichées, titres sticky « Mont Ventoux (162) » / « Luberon (106) »)
- [x] Marqueur 3D hôtel : épinglon (cône + tête) + anneau au sol pulsant + faisceau, ancré sur le terrain (y=0 monde) → testé visuellement (bouton « Hôtel »)
- [x] Tester en navigateur (Edge) : case routes OK, groupes OK, marqueur OK, recherche/filtres toujours OK → + bonus : recherche « ventoux »/« luberon » filtre par groupe ; zéro erreur console
- [x] Mettre à jour `DOC.md` + bumper les `?v=N` (sentiers.js?v=2, routes.js?v=1, liste.js?v=4, rando.js?v=4)