# Brouillard bleu du dézoom (carte touristique 3D) — TERMINÉ

**Dernière étape en cours : aucune — TERMINÉ (2026-12-18)**

## Objectif

Quand la caméra est dézoomée sur mobile (HUD ~10 000 m), le relief disparaît :
tout est noyé dans le bleu du ciel. Faire rester le relief visible.

## Diagnostic

- [x] Reproduire le problème : capture mobile 390×844, caméra inclinée à
  y = 30 000 unités monde (= « 10 075 m » affiché au HUD) → tout le sol est
  bleu. Cause : `scene.fog = new THREE.Fog(0x9db8d8, 9000, 45000)` fixe dans
  carte3d.js ; à ce zoom le sol est à 30 000–42 000 unités → 90 %+ de brouillard.
- [x] Comprendre le HUD : altitude affichée = `h0 + cam.position.y / exag`,
  donc « 10 000 m HUD » ≈ 30 000 unités monde (exagération verticale).

## Correctif

- [x] Fog dynamique dans `boucle()` (carte3d.js) : `near = max(9000, 1,2 ×
  distance caméra→cible)`, `far = near + 36 000` → le voile suit le zoom,
  brume d'horizon conservée, zoom serré inchangé (min 9 000).
- [x] Hook `window.__carte3d` expose `scene` (pour tester le fog).
- [x] Bumper le cache : carte3d.js v=8 → v=9 dans index.html.

## Tests

- [x] 4 nouveaux tests fog dans `viewer\_test_mobile.py` (near = 1,2 × distance ;
  épaisseur 36 000 ; dézoom → centre de l'écran < 40 % pixels bleu ciel, mesuré
  0 % ; zoom serré → near reste 9 000) + régressions : **22/22**.
- [x] Régression desktop `_test_34km.py` : **12/12**.
- [x] Vérification en ligne après push.

## Suite possible (non fait, hors périmètre)

- Même fog fixe dans `viewer/rando.html` et `viewer/viewer.html` (pages locales,
  pas publié) — à corriger si Jo s'en plaint un jour.