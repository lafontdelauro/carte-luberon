# Rando-app : lisser les routes + boutons de tri par groupe

**TERMINÉ (2026-12-16)**

**Objectif :** les routes/chemins « en ligne droite dans tous les sens » deviennent
des courbes lisses (lissage de Chaikin au rendu — la donnée OSM brute est pauvre :
médiane 6-9 nœuds/way, donc on ne peut pas inventer de la géométrie, seulement
arrondir), deux boutons en haut de la liste affichent/masquent les groupes
« Mont Ventoux » / « Luberon », et la couche dense est scindée en 2 cases
(« Routes » cochée par défaut, « Chemins » décochée) après diagnostic :
la vraie cause de l'aspect « n'imp » est la densité (8 838 chemins ruraux),
pas seulement les lignes droites.

## Étapes

- [x] Diagnostiquer les routes : donnée brute OSM confirmée pauvre (API map : médiane 6-9 nœuds) → le lissage au rendu (Chaikin) est la bonne solution, pas re-télécharger
- [x] Diagnostiquer l'aspect « maillée » : 52 % des voies à 2 pts seulement + densité ; test en direct : routes seules (6 586) bien plus lisibles que tout (15 424) → Jo choisit « 2 cases : Routes + Chemins »
- [x] liste.js : état des groupes + basculeGroupe() + filtre dans visible()
- [x] rando.html : 2 boutons toggles « Mont Ventoux » / « Luberon » + bumper ?v
- [x] rando.js : câblage boutons + lissage Chaikin dans majRoutes
- [x] Tester en navigateur : courbes lisses (221 102 sommets = ×4 Chaikin), boutons filtrent la liste (268→106→162→268), recherche/filtres OK, zéro erreur console
- [x] rando.html + rando.js : scinder la case unique en 2 cases « Routes » (cochée par défaut) / « Chemins » (décochée), filtrage par type de voie (track/path/bridleway/steps = chemin)
- [x] Tester en navigateur : défaut = routes seules (89 644 sommets), + Chemins = 221 102, les 2 décochées = couche retirée, Chemins seules = 131 458, zéro erreur console
- [x] Mettre à jour DOC.md