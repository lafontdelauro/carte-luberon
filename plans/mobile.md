# Mobile : déplacement tactile + tap pour fermer le menu

**TERMINÉ**

Objectif : sur téléphone, un glisser à un doigt déplace la carte comme Google Maps, et un tap sur la carte ferme le menu de gauche.

- [x] 1. `carte3d.js` : `ctrl.touches.ONE = THREE.TOUCH.PAN` (1 doigt = déplacer la carte ; 2 doigts = zoom + déplacement, déjà le défaut)
- [x] 2. `carte3d.js` : tap court sans mouvement sur le canvas → ferme la sidebar (uniquement si écran ≤ 768 px, comme le CSS)
- [x] 3. `style.css` : `touch-action: none` sur le canvas de la carte (double sécurité anti-scroll/zoom navigateur)
- [x] 4. `index.html` : bumper les cache-busters (carte3d.js v=7, style.css v=11)
- [x] 5. Test Playwright tactile (`viewer\_test_mobile.py`) : 1 doigt déplace la cible caméra (pan, pas rotation : l'offset caméra→cible garde sa direction et sa longueur) ; tap ferme le menu ; régression desktop (clic ne ferme pas le menu) ; 0 erreur console — **10/10 OK**
- [x] 6. Régression desktop : `viewer\_test_34km.py` — **12/12 OK**
- [x] 7. DOC.md à jour + commit + push