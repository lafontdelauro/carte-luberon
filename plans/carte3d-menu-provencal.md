# Menu gauche carte-3d — style « carte postale provençale » (18/12/2026)

**TERMINÉ** (2026-12-18)

## Objectif
Rendre le menu de gauche moins « généré par IA » : fond papier crème, titres serif (Georgia), accents terracotta/olive, angles droits, fines bordures encre, emojis supprimés.

## Étapes
- [x] 1. État des lieux : lister tous les emojis du menu (HTML + dictionnaire i18n) et les règles CSS concernées
- [x] 2. Retirer les emojis du menu (index.html + i18n.js FR/EN)
- [x] 3. Repeindre style.css : palette provençale, serif Georgia, angles droits, bordures fines, boutons/panneaux sans ombres
- [x] 4. Cache-busters (style.css v=9, i18n v=7) + test headless : 0 erreur JS, capture d'écran du menu, régression test_lightbox 12/12
  - Test test_menu_provencal.py : 21/21 OK (fond crème, Georgia, terracotta small-caps, angles droits, olive, FR/EN sans emoji, 0 erreur JS).
  - Piège corrigé dans le test : `innerText` applique le `text-transform: uppercase` CSS des labels → utiliser `textContent` pour vérifier les textes traduits.
  - Régressions : test_lightbox 12/12, test_villes 21/21, test_fiche_plus 26/26, test_reliefs 7/7 — tout OK.
  - Captures : %TEMP%\opencode\menu_provencal_sidebar.png + menu_provencal_page.png.
- [x] 5. DOC.md + commit git
