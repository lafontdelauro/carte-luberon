# Flèches à l'écran (navigation tactile) — retour à l'ancienne méthode

**Dernière étape en cours : TERMINÉ**

Objectif : sur mobile, le glisser à 1 doigt revient à l'ancienne méthode (tourner autour du centre, défaut OrbitControls), et 4 flèches à l'écran (bas droite) font exactement le travail des touches fléchées du clavier pour se déplacer.

- [x] 1. `carte3d.js` : retirer `ctrl.touches.ONE = THREE.TOUCH.PAN` (retour défaut = 1 doigt tourne, 2 doigts zoom/déplace)
- [x] 2. `index.html` : cluster 4 flèches ↑↓←→ (HTML) + bumpers cache (carte3d.js v=8, style.css v=12)
- [x] 3. `style.css` : style des flèches « carte postale provençale » (crème, terracotta, angles droits) + touch-action/user-select
- [x] 4. `carte3d.js` : brancher les flèches = événements clavier synthétiques (`ArrowUp`…) envoyés à `window` → navigation.js les traite à l'identique (maintien = déplacement continu)
- [x] 5. Tester `_test_mobile.py` : 18/18 (1 doigt tourne : cible stable + distance conservée ; maintien flèche ↑ déplace caméra+cible ; relâchement = 0 dérive ; tap ferme menu ; 0 erreur console ; régression desktop incluse)
- [x] 6. Régression `_test_34km.py` : 12/12
- [x] 7. DOC.md + commit + push + vérification en ligne

TERMINÉ

Notes techniques :
- `viewer/navigation.js` volontairement NON modifié (partagé avec rando.html) : les flèches envoient de vrais `KeyboardEvent` avec le bon `code` (`data-code`), donc le handler existant (Set de touches tenues, `maj()` par image) fait tout, y compris le maintien prolongé.
- Capture visuel mobile : `C:\Users\sram9\AppData\Local\Temp\opencode\test_mobile_fleches.png` (cluster bas droite, terracotta).