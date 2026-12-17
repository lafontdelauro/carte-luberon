# Lot 3 carte-3d (17/12/2026) — git + villes + hauteurs + lightbox + menu

Dernière étape en cours : 1. git

## Objectif
Mettre le projet sous git, puis : hauteur max sous les étiquettes montagne, lightbox photo avec croix, grandes villes dans la zone, idées menu gauche.

## Étapes
- [ ] 1. git init + .gitignore (gros binaires exclus) + commit d'état initial
- [ ] 2. Vérifier haversine des 6 villes (Avignon, Cavaillon, Carpentras, Apt, Saint-Rémy, Orange) dans le disque 34 km centré hôtel
- [ ] 3. Ajouter les villes dans la zone au pipeline géocodage (geocode.py → data-geo.js) + affichage carte
- [ ] 4. Hauteur max sous chaque étiquette 🏔️ (data-reliefs.js → marqueurs3d.js + style)
- [ ] 5. Lightbox image avec croix de fermeture (galerie fiche3d.js + CSS + i18n)
- [ ] 6. Tests headless (nouvelles fonctions + régressions fiche-plus)
- [ ] 7. Idées menu gauche proposées à Jo (attente de son choix)
- [ ] 8. DOC.md ×2 + user.md + récap final