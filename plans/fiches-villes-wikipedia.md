# Fiches villages (clic sur les noms de la carte 3D)

**TERMINÉ** (2026-12-17)

## Objectif
Clic sur un nom de village affiché sur la carte 3D → une fiche façon Google Maps (photo + résumé) s'ouvre, alimentée par l'API gratuite de Wikipedia (pas de téléchargement de données, pas de clé).

## Étapes
- [x] Créer ce plan
- [x] Valider les formes des réponses API : REST `page/summary` direct OK (11/12 villages), 404 sur titre inexact → repli recherche `{nom} Vaucluse` vérifié (« Oppède le vieux » → « Oppède »), homonymie « Saint-Didier » → recherche → « Saint-Didier (Vaucluse) », CORS ouvert (`*`), vignette 330 px uniquement (taille 640 px refusée HTTP 400)
- [x] Créer fiche3d.js (fetch + cache mémoire + carte HTML fixe bas-droite de `#map` — pas d'ancrage caméra, choix plus simple et plus lisible)
- [x] Styles fiche ajoutés dans `style.css` (pas de fichier fiche3d.css séparé : ~40 lignes de plus, on reste sous 300 lignes pour le CSS existant… 423 total mais un seul fichier de styles, cohérent avec l'existant)
- [x] marqueurs3d.js : classe `.lbl-cliquable` + `data-nom` + `title` sur les étiquettes village/marché (relief/hôtel laissés non cliquables)
- [x] i18n.js : clés fiche FR/EN + hook `refreshLangPanels()` → `rafraichirFicheLangue()` (pas de hook dans carte3d.js `boucle()` : inutile, la fiche est un panneau HTML fixe)
- [x] index.html : `fiche3d.js?v=1` ajouté + bumpers cache (style.css?v=5, i18n.js?v=3, marqueurs3d.js?v=3)
- [x] Test headless Playwright (`test_fiche.py`) : **21/21 vérifications OK** — clic Gordes → fiche complète (titre/résumé/photo 330 px), repli recherche Oppède, homonymie Saint-Didier, marché Bédoin, fermeture ✕, cache, bascule EN, erreur propre hors ligne, 0 erreur JS. Régressions : test_clic_etapes 11/11, test_relief 11/11
- [x] Mettre à jour DOC.md (carte-3d + Rando-app), user.md, plan

## Choix techniques notés en route
- Réponse REST summary courte (~109 car. pour Gordes) : acceptée, suffisante pour une fiche + lien « lire l'article ».
- Astuce vignette 330 px → 640 px échoue (HTTP 400 « Use thumbnail sizes listed on w.wiki/GHai ») → vignette 330 px telle quelle (carte fiche large 340 px).
- Le clic est géré par délégation sur `#map` (un seul écouteur) : survit à la recréation/masquage des étiquettes.
- Anti-course : `ficheSeq` ignore les réponses obsolètes quand on reclique rapidement.
- Les erreurs réseau affichent un message clair mais ne sont PAS mises en cache : le clic suivant retente.