# Rando-app : déplacement libre sur la carte (clavier)

**TERMINÉ (2026-12-16)**

**Dernière étape en cours : création du plan**

**Objectif :** permettre à Jo de se déplacer sur la carte au clavier (ZQSD/WASD/flèches)
comme dans Google Maps : avancer/reculer par rapport à la direction de la vue, se
déplacer latéralement, vitesse adaptée au niveau de zoom, Maj = rapide.

**Contexte :** aujourd'hui OrbitControls ne répond qu'à la souris (clic gauche =
rotation, clic droit = déplacement). rando.js fait 275 lignes (limite ~300) → la
logique de navigation va dans un nouveau petit module `viewer/navigation.js`
(1 rôle = 1 fichier).

**Convention monde :** 1 unité monde = 1 mètre. Clamp du point de visée à ~25 km
du centre pour ne pas se perdre hors du disque de 15 km.

## Étapes

- [x] Créer `viewer/navigation.js` : init caméra/contrôles, écoute keydown/keyup
  (event.code physique → AZERTY et QWERTY fonctionnent), déplacement relatif à la
  vue, vitesse ∝ distance au point de visée, Maj = ×3, clamp 25 km
- [x] Brancher dans `rando.html` (script navigation.js?v=1, bumper rando.js → v9)
  + appeler `Nav.init()` après création des contrôles et `Nav.maj()` dans la
  boucle de rendu
- [x] Ajouter une ligne d'aide visible dans l'UI (clic gauche/droit, molette, clavier)
- [x] Tester en navigateur : les 4 directions bougent la caméra (W avance, flèche
  latéral, S revient en arrière à la position exacte), frappe dans le champ de
  recherche = pas de mouvement caméra, zéro erreur console
- [x] Mettre à jour DOC.md + cocher ce plan