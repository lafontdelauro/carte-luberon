# Carte-3d : emojis villes supprimés + logo hôtel détouré + bandeau hôtel adouci (18/12/2026)

**TERMINÉ (18/12/2026)**

## Objectif
1. Supprimer le préfixe 🏙️ des étiquettes de grandes villes (marqueurs 3D).
2. Remplacer l'emoji 🏨 de l'étiquette hôtel par le logo de l'hôtel (version bleue, détourée, meilleure qualité).
3. Changer le fond rouge (#b71c1c) du bandeau étiquette hôtel par une couleur plus douce (bleu-vert du logo).

## Étapes
- [x] 1. État des lieux : emojis dans marqueurs3d.js (l.70 🏙️, l.180 🏨), rouge du bandeau style.css l.114, logo.png actuel = capture basse qualité (136×245)
- [x] 2. Source trouvée par Jo : `Desktop\hotel\logo.jpg` (2481×3508, A4). Extraction zone bleue + détourage flood fill → `logo-hotel.png` projet (137×240, 33 Ko), vérifié visuellement
- [x] 3. marqueurs3d.js : préfixe 🏙️ supprimé (l.70) ; étiquette hôtel = <img logo-hotel.png> + texte (l.180) ; commentaires mis à jour
- [x] 4. style.css : `.lbl-hotel` fond rouge → papier crème #f7f1e3, texte teal #114d5f, bordure terracotta #b5542a, text-shadow off, flex + gap ; `.logo-hotel` hauteur 30px
- [x] 5. Cache-busters (style.css v=10, marqueurs3d.js v=6) ; test_logos_villes.py créé : 14/14 ; régressions test_villes 21/21 (mis à jour), test_reliefs 7/7 (mis à jour), test_lightbox 12/12, test_fiche_plus 26/26, test_menu_provencal 21/21 ; captures vérifiées
- [x] 6. DOC.md ×2 + user.md + commit git