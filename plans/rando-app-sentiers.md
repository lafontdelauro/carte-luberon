# Rando-app : sentiers du coin pré-chargés sur le relief 3D

**TERMINÉ** (dernière vérif navigateur faite le 2026-12-15)

**Objectif :** un outil local « randonnée » (dossier neuf `Rando-app`, base `Rando` intacte) qui liste les sentiers du coin (OpenStreetMap/Overpass, rayon 15 km autour de l'hôtel) et permet de les voir tracés sur le relief 3D avec profil d'altitude, distance et dénivelé calculés depuis le vrai MNT.

## Étapes

- [x] Créer le dossier `Rando-app` et y copier les données du viewer (height.bin, meta.json, points.js, three.js)
- [x] Écrire `telecharger_sentiers.py` : requête Overpass (miroirs + retries), géométrie des sentiers, conversion Lambert-93, stats depuis height.bin (distance, D+, altitudes), export `sentiers.js`
- [x] Lancer le téléchargement et vérifier la qualité : 268 sentiers (255 pédestres), 0,6 Mo. Via Domitia + circuits Luberon + Grand Tour du Petit Luberon présents ; « Traversée du Vercors » = mauvaise étiquette OSM mais tracé local réel (1,8 km de l'hôtel)
- [x] Développer le viewer randonné : liste des sentiers (clic = trace sur le relief 3D) + profil d'altitude. Découpage en 4 modules ≤ 300 lignes : terrain3d.js, liste.js, profil.js, rando.js. Pas de filtre « mixte » (0 mixte dans les données)
- [x] Tester en navigateur (Edge) : liste 268 OK, sélection Via Domitia = tube 3D + profil OK, filtre VTT (13) OK, recherche « luberon » (1) OK, « Tous les sentiers » (lignes vert/orange) OK, exagération ×8 OK, clic profil = vol caméra OK, bouton Hôtel OK. Bugs corrigés en route : terrain noir (flag `sale`), cache navigateur (bumper ?v), ligne verte du profil (double division du pas), vol caméra gelé quand l'onglet est throttlé (passé en animation temps réel `performance.now`)
- [x] `lancer_rando.bat` (port 8766) + `mettre_sentiers_a_jour.bat` + `requirements.txt` + `DOC.md`
- [x] Bilan final à Jo (envoyé)

## Note — filtrage pédestre vs VTT

Les 2 filtres (Tous / Pédestre / VTT) sont dans l'interface : à Jo de me dire
s'il veut aussi une curation manuelle de la liste (s entiers sans nom, doublons
d'étapes GTV…). Pas bloquant : la recherche + les filtres suffisent pour l'usage.