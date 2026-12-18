# Carte 3D touristique — La Font de Lauro (sous-projet de Rando-app)

Recréation du site `Desktop\carte qwen` (villages, marchés, itinéraires) mais
avec la **carte plate du Luberon remplacée par le relief 3D** qui tourne déjà
dans `viewer\` (Three.js + `height.bin`, LiDAR HD, **disque 35 km** depuis le
2026-12-17). **2026-12-17 (2) : la partie œnotourisme a été supprimée
définitivement** à la demande de Jo (carte plate Leaflet, 59 adresses,
fichiers effacés). Un HUD (boussole + altitude caméra) a été ajouté en haut à
droite. L'ancien site `carte qwen` n'est pas touché.
**Lot 3 (2026-12-17)** : projet sous git local (commit initial 98c2744) ;
+6 grandes villes 🏙️ (Avignon, Cavaillon, Carpentras, Apt, Saint-Rémy,
Orange) ; +hauteur max sous chaque étiquette 🏔️ ; +lightbox de la galerie
(remplace l'ouverture d'onglet) ; disque porté de 34 à **35 km** pour inclure
Orange (33,7 km de l'hôtel).
**Lot 4 (2026-12-18) : refonte graphique du menu de gauche** au style « carte
postale provençale » à la demande de Jo (rendu « moins IA ») : fond papier crème
#f7f1e3, titres serif Georgia, accents terracotta #b5542a / olive #6b7a3f,
angles droits, fines bordures encre, emojis supprimés du menu (HTML + i18n
FR/EN). Purement cosmétique : aucune fonctionnalité changée. Les emojis des
fiches Wikipedia (🔍 📖 🚗) sont volontairement restés — hors périmètre menu,
à confirmer avec Jo.
**Lot 5 (2026-12-18)** : emojis 🏙️ **supprimés** des étiquettes de grandes
villes (le texte = le nom seul) ; étiquette hôtel = **vrai logo détouré de
l'hôtel** (`logo-hotel.png` 137×240, extrait du `Desktop\hotel\logo.jpg` A4
fourni par Jo, flood fill depuis les bords + LANCZOS) au lieu de l'emoji 🏨 ;
bandeau hôtel **adouci** (rouge #b71c1c → fond papier crème #f7f1e3, texte
teal sombre #114d5f, bordure terracotta #b5542a). Les emojis 🛖 (marchés) et
⚑ (waypoints) sont **volontairement gardés**, en attente de confirmation de Jo.

## Comment lancer

- Double-clic sur `..\lancer_carte3d.bat` (à la racine de Rando-app) → serveur
  local sur le **port 8767** + ouverture de http://localhost:8767/carte-3d/.
- Le serveur HTTP est **obligatoire** : le navigateur refuse de charger
  `viewer\height.bin` en file:// (fetch bloqué).
- Premier affichage : ~95 Mo de relief à charger (barre de progression).

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page unique : sidebar (langue, itinéraires, marchés, téléchargements) + conteneur `#map` (3D) avec le HUD `#hud` (boussole + altitude) superposé en haut à droite et la fiche Wikipedia `#fiche` (bas-droite). **L'ordre des scripts en fin de body est important** : data-reliefs.js AVANT geo3d.js (geo3d appelle `buildGeoByName()` au chargement) et carte3d.js EN DERNIER. |
| `fiche3d.js` | **(2026-12-17)** Fiches villages/marchés façon Google Maps : clic sur une étiquette `.lbl3d.lbl-cliquable` → panneau `#fiche` en bas-droite de `#map`. Alimenté par l'API gratuite de Wikipedia FR/EN sans clé : REST `page/summary` (titre direct), repli recherche `{nom} Vaucluse` si 404 (ex. « Oppède le vieux » → « Oppède »), détection page d'homonymie → recherche (ex. « Saint-Didier » → « Saint-Didier (Vaucluse) »). Cache mémoire « langue\|nom », anti-course via `ficheSeq`, erreurs affichées proprement jamais mises en cache, rechargement au changement de langue (`refreshLangPanels` → `rafraichirFicheLangue()`). Délégation de clic posée UNE seule fois sur `#map`. **Le 2026-12-17 (3 nouvelles fonctionnalités)** : ① clic sur une étiquette village/marché déclenche EN PLUS le vol caméra vers le village (réutilise `volerVersEtape()` de panneaux3d.js, aucune logique dupliquée) ; ② bouton « 🚗 Y aller » = lien `google.com/maps/dir/?api=1&origin={hôtel}&destination={village}` sans clé (origine = alias `geoByName["Hôtel la font de lauro"]`, bouton masqué si coords inconnues) ; ③ galerie « Photos » : `generator=images` + `prop=imageinfo` + `iiurlwidth=330`, filtrage client-side JPEG ≥ 400×300 avec thumburl, vignettes 330 px cliquables → **lightbox plein écran** (depuis le 2026-12-17, au lieu d'un nouvel onglet : croix ✕, clic sur le fond ou Échap ferment ; `ouvrirLightbox()`/`fermerLightbox()`), galerie silencieuse en cas d'échec (n'affiche jamais d'erreur). Les clics sur les étiquettes **villes** passent par la même délégation → fiche Wikipedia. |
| `style.css` | Mise en page (sidebar, badges, étiquettes 3D `.lbl3d` dont `.lbl-relief`, `.lbl-alt` (hauteur sous 🏔️, 2026-12-17), `.lbl-cliquable`, HUD `#hud`/`#boussole`/`#hud-alt`, fiche `#fiche`/`.fiche-*` dont bouton « Y aller » `.fiche-yaller`, galerie `.fiche-galerie-vignette` et **lightbox `.lightbox3d*`** (z-index 4000) — 2026-12-17). **Depuis le 2026-12-18 : le menu suit la charte « carte postale provençale »** (fond papier crème #f7f1e3, titres Georgia + petites capitales, terracotta #b5542a / olive #6b7a3f, angles droits partout, bordures encre fines, pas d'ombres). **2026-12-18 (lot 5) : `.lbl-hotel` adouci — fond crème #f7f1e3, texte teal #114d5f, bordure terracotta #b5542a, text-shadow off, flex + gap 6px (remplace le rouge #b71c1c) ; `.logo-hotel` = img 30 px de haut.** NB test : vérifier les textes via `textContent` et non `innerText` (`innerText` applique le `text-transform: uppercase` CSS des labels). |
| `carte3d.js` | Chef d'orchestre 3D : charge `meta.json` + `height.bin`, init T3D, scène/caméra/contrôles, boucle de rendu, `majHud()` (boussole + altitude caméra), masquage de `#chargement`. |
| `geo3d.js` | Conversions GPS ↔ monde : WGS84 → Lambert-93 (proj4, ordre **[lon, lat]**, définition EPSG:2154 déposée ici, identique à `viewer\coordonnees.js`), Lambert-93 → monde T3D via `T3D.monde()`. API : `geoByName()`, `worldPos()`, `inZone()`, `outsideBadge()`. Gère l'alias « Hôtel » → « Hôtel la font de lauro ». |
| `marqueurs3d.js` | Marqueurs 3D : cônes pour villages/marchés/hôtel/points, étiquettes HTML `.lbl3d` projetées dans `#map` (`updateLabels`), `retirerMarqueursParRole()` quand on change d'itinéraire de jour de marché. **Depuis le 2026-12-17 : `creerMarqueur()` donne aux étiquettes village/marché la classe `.lbl-cliquable` + `data-nom` + `title`** (les étiquettes relief/hôtel restent non cliquables). **Lot 3 : rôle « ville »** (violette 0x6a1b9a, `.lbl-cliquable` → fiche Wikipedia via la délégation existante ; jamais masquée par les filtres de panneaux3d.js qui ne ciblent que village/waypoint/marché) ; anti-doublon `aMarqueurPermanent(nom)` : pas de 🛖/⚑ superposé à une ville permanente de même nom (Carpentras/Apt sont des marchés ET des villes → seul le permanent prime). **Lot 5 (2026-12-18) : plus de préfixe 🏙️ sur les étiquettes villes (texte = nom seul, demande de Jo) ; étiquette hôtel = `<img logo-hotel.png>` + texte « Hôtel La Font de Lauro », plus d'emoji 🏨.** `creerEtiquetteRelief(nom, dyLbl)` : étiquette seule 🏔️ `.lbl-relief`, rôle « relief » **jamais masquée** ; **lot 3 : sous-ligne `.lbl-alt` avec l'altitude max** (`formateAlt()` : séparateur espace en FR, virgule en EN ; rappelée au changement de langue via `refreshReliefAlts()` appelé par i18n `refreshLangPanels`). `updateLabels()` applique un décalage vertical par marqueur (`grp.userData.dyLbl`, défaut 40 ; les reliefs reçoivent 120). **Note (2026-12-17)** : la logique « point hors disque → pas de marqueur 3D, juste un badge sidebar » existe toujours, mais depuis le passage au disque 35 km **aucun lieu n'est hors zone** → plus aucun badge ; tout est visible en 3D (seuls les marketVillages avec `coords: null` comme Sault/Bédoin attendent la sélection de leur jour de marché pour apparaître). |
| `itineraires3d.js` | Itinéraires « Luberon » / « Monts de Vaucluse » : segments droits entre waypoints, densifiés (~50 m) et drapés sur le relief (`T3D.hauteure()` + 15 m). Pas de snapping sur les vraies routes. Doublons Coustellet/Hôtel ignorés en 3D. |
| `panneaux3d.js` | Sidebar : sélection d'itinéraire (liste des étapes + vol caméra), sélection du jour de marché (liste des marchés du jour ; les marketVillages sans coords — Sault, Bédoin — apparaissent en 3D seulement le jour de leur marché). **Depuis le 2026-12-17 : les étapes d'un itinéraire sont cliquables** (classe `.etape-clicable` + `data-nom` quand `geoByName` connaît leurs coordonnées) — clic = vol caméra de 1,2 s vers le village (`volerVersEtape()`). Délégation d'événement posée UNE seule fois sur `#route-info` : elle survit aux remplacements `innerHTML` de `updateRoute()`. |
| `data.js` | Données touristiques : 2 itinéraires (waypoints nommés), marchés par jour. |
| `data-geo.js` | Données générées par `geocode.py` : `GEO_VILLAGES` (12), `GEO_MARCHES` (10), `GEO_AUTRES` (Pont Julien, Hôtel), **`GEO_VILLES` (6 grandes villes : Avignon, Cavaillon, Carpentras, Apt, Saint-Rémy-de-Provence, Orange — lot 3)** — WGS84 {lat, lon}. Ne pas éditer à la main. |
| `data-reliefs.js` | **Écrit à la main** (2026-12-17) : `GEO_RELIEFS` = 4 grands reliefs ancrés sur coordonnées vérifiées (Mont Ventoux 44.1740/5.2784 = sommet 1899 m ; **Le Luberon 43.80/5.21 = crête ouest, 669 m, commune Ménerbes — déplacé le 17/12 depuis 43.98/5.49 à la demande de Jo, côté Robion/Oppède/Lacoste/Bonnieux** ; Monts de Vaucluse 43.95/5.15 ; Les Alpilles 43.76/4.86 = Saint-Rémy). Tous DANS le disque 34 km. |
| `geocode.py` | Outil de régénération de `data-geo.js` : Nominatim (1 req/s, politique OSM) + altitudes open-meteo. Usage : `py geocode.py` depuis ce dossier. Nécessite `requests`. |
| `i18n.js` | FR/EN : dictionnaire + `applyLang()` (traduit tous les `data-i18n*`). Clés œnotourisme supprimées le 2026-12-17 ; clés de la fiche Wikipedia ajoutées le 2026-12-17 (`ficheChargement`, `ficheErreur`, `ficheIntrouvable`, `ficheArticle`, `ficheYAller`, `fichePhotos`, `ficheFermer`) ; **lot 3 : `lightboxFermer`** (« Fermer (Échap) » / « Close (Esc) ») ; `refreshLangPanels()` appelle `rafraichirFicheLangue()` et `refreshReliefAlts()` si définis. **2026-12-18 : emojis retirés des libellés du menu** (bouton télécharger, pastilles d'étapes, sélecteurs) — les emojis des fiches Wikipedia restent (hors périmètre menu). |
| `carte_luberon.jpg`, `plan luberon.pdf`, `logo.png`, `images\` | Cartes/téléchargeables (bouton « Télécharger ») + visuels, repris du site original. L'ancien `logo.png` (136×245) n'est référencé par aucun code : laissé en place. |
| `logo-hotel.png` | **Lot 5 (2026-12-18)** : logo de l'hôtel détouré (137×240, 33 Ko — ovale teal #114d5f + « La font de lauro — HÔTEL »). Extrait du `Desktop\hotel\logo.jpg` fourni par Jo (A4 2481×3508, deux logos : bleu et rouge) : zone bleue par détection de saturation, détourage flood fill depuis les bords, redimensionné LANCZOS. Utilisé dans l'étiquette 3D hôtel (`marqueurs3d.js`, img `.logo-hotel`). |

## Dépendances externes (dossier `..\viewer\`)

`three.min.js`, `OrbitControls.js`, `terrain3d.js` (module T3D), `navigation.js`
(ZQSD/WASD), `proj4.min.js`, `meta.json`, `height.bin` (**depuis le 2026-12-17 :
6900×6900 @ 10 m, disque 35 km** (rayon_px 3500 depuis le lot 3 pour inclure
Orange à 33,7 km), 95,2 Mo** — sous la limite GitHub Pages de
100 Mo/fichier mais juste, à surveiller à la publication ; l'original
12400×12400 @ 2,5 m est dans `..\viewer\height_2.5m.backup.bin`). Rien n'est
dupliqué : le sous-projet consomme le viewer existant.

## Choix techniques

- **Un seul conteneur de carte** (`#map`, 3D) : le « Carte : » et la carte
  œnotouristique plate (Leaflet) ont été **supprimés définitivement le
  2026-12-17** à la demande de Jo (fichiers effacés, projet hors git).
- **HUD haut-droite** : boussole (cadran N/E/S/O tournant selon l'azimut de la
  vue, `majHud()` dans carte3d.js) + altitude de la caméra elle-même
  (`T3D.h0 + cam.position.y / T3D.exag`, style « eye altitude » Google Earth ;
  exact à l'intérieur du disque, approximation en bordure — acceptable pour un
  badge). Lettre O/ouest traduite O↔W via i18n.
- **Coordonnées réelles WGS84 partout** dans les données ; une seule fonction de
  conversion (geo3d.js) évite les doubles définitions Lambert-93.
- **Points hors zone 3D masqués** : logique désormais inutile en pratique.
  Avant le 2026-12-17, 9 lieux étaient à plus de 15 km de l'hôtel (Sault,
  Lourmarin, Apt, Bédoin, Bonnieux, Pont Julien, Lacoste, Carpentras,
  Roussillon) et n'avaient pas de marqueur 3D. **Depuis le passage au disque
  34 km, tous sont dans la zone : 0 badge « hors zone », tout est en 3D.** Le
  code de masquage (geo3d.js `inZone`) reste en place et redeviendra actif si
  le disque rétrécit un jour.
- **Étiquettes 3D = HTML projeté** (pas de sprites WebGL) : lisibles,
  traduisibles, sans texture. Masquées quand le point est derrière la caméra.
- **Étiquettes « grands reliefs » (2026-12-17)** : 4 étiquettes 🏔️ (Mont
  Ventoux, Le Luberon, Monts de Vaucluse, Les Alpilles) posées sur le terrain
  réel comme les villages. Les coordonnées ont été vérifiées par reverse
  geocoding Nominatim (le point 44.5583/5.6847, souvent donné comme « sommet du
  Ventoux », ne culmine qu'à 886 m : ce n'est PAS le sommet). Le rôle « relief »
  n'est jamais masqué par le sélecteur de jour de marché ; les libellés ne sont
  pas traduits (noms propres géographiques).

## Testé (2026-12-17)

Fix cache (2026-12-17) : `carte3d.js?v=2` dans index.html + fetch `no-store`
sur height.bin/meta.json → la zone 3D vide chez Jo (Edge qui sert d'anciennes
données du cache) est résolue, vérifié dans son Edge réel (capture, 0 erreur).
**2026-12-17 (2) : bump de cache `carte3d.js?v=3`, `style.css?v=2`,
`i18n.js?v=2`** (fichiers modifiés par la suppression œno + ajout du HUD).
**2026-12-17 (3) : bump `carte3d.js?v=4`, `style.css?v=3`, `geo3d.js?v=2`,
`marqueurs3d.js?v=2` + nouveau `data-reliefs.js`** (étiquettes des 4 grands
reliefs).
**2026-12-17 (4) : bump `style.css?v=4`, `data-reliefs.js?v=2`,
`panneaux3d.js?v=2`** (étiquette « Le Luberon » déplacée côté villages perchés
+ étapes d'itinéraire cliquables).
**2026-12-18 : bump `style.css?v=9`, `i18n.js?v=7`** (refonte du menu).

Test menu provençal (2026-12-18, `test_menu_provencal.py`) : 21/21 OK — fond
papier crème, Georgia, en-tête terracotta small-caps, angles droits, bouton
olive, pastilles carrées, panneaux marchés à filet olive, bascule FR/EN sans
emoji, 0 erreur JS. Régressions du même jour : test_lightbox 12/12, test_villes
21/21, test_fiche_plus 26/26, test_reliefs 7/7 — tout OK.

**2026-12-18 (lot 5) : bump `style.css?v=10`, `marqueurs3d.js?v=6`.**

Test lot 5 (2026-12-18, `test_logos_villes.py`) : **14/14 OK** — plus aucun
🏙️ ni 🏨 dans le DOM, 6 étiquettes villes = nom seul, étiquette hôtel = img
logo chargée (naturalWidth > 0, 30 px) + texte, fond du bandeau crème
rgb(247,241,227) / texte teal rgb(17,77,95), Sault garde son 🛖 (marchés non
touchés), 0 erreur JS/console. Tests mis à jour en conséquence : test_villes
21/21 (plus de préfixe 🏙️ attendu), test_reliefs 7/7 (villes reconnues par
texte exact). Régressions relancées : test_lightbox 12/12, test_fiche_plus
26/26, test_menu_provencal 21/21 — tout OK. Captures vérifiées visuellement.

Test clic-étapes (2026-12-17, `test_clic_etapes.py`) : 11/11 vérifications OK —
11 étapes du route1 toutes cliquables (coordonnées geo connues), clic sur
Ménerbes → la caméra atterrisse exactement sur l'étape (écart 0,0 unité),
curseur pointer, délégation d'événements qui survit au changement
route1→route2, 0 erreur console. NB : sous headless (SwiftShader ~2 fps) le vol
de 1,2 s ne se complète pas en 2,5 s d'attente réelle ; le test force la
complétion (`vol.t = 1.0` puis `boucle()`).

Test étiquettes-relief (2026-12-17, `_test_relief.py`) : 11/11 vérifications
OK — 4 étiquettes `.lbl-relief` dans le DOM et projetées à l'écran, 4 groupes
rôle « relief », 0 erreur console, les 4 reliefs restent visibles quels que
soient le jour de marché sélectionné et la langue FR/EN, régression villages
OK.

Test automatisé Playwright (`viewer\_test_34km.py`, 2026-12-17) sur les DEUX
pages (carte-3d :8767 et rando :8766) : relief 34 km chargé (grille
6900×6900), 12/12 vérifications OK — dont les 4 lieux de marché testés le jour
de leur marché (Carpentras/vendredi, Apt/mardi, Sault/mercredi, Bédoin/lundi →
label 3D visible), 0 badge « hors zone », 1009 sentiers sur la page rando,
**aucune erreur console/page**.

Test HUD (2026-12-17) : boussole en haut à droite, cadran rotate(180°) en
regardant le sud / rotate(0°) en regardant le nord, altitude caméra affichée
(3 741 m en vol initial, suit la caméra : +6 000 monde = +2 000 m), O→W en
anglais, 0 erreur console.

**2026-12-17 (5) : bump `style.css?v=5`, `i18n.js?v=3`,
`marqueurs3d.js?v=3` + nouveau `fiche3d.js?v=1`** (fiches villages/marchés
Wikipedia).

Test fiches Wikipedia (2026-12-17, `test_fiche.py`) : 21/21 vérifications OK —
17 étiquettes villages/marchés cliquables (classe + data-nom + curseur
pointer), les 5 étiquettes relief/hôtel restent non cliquables, clic Gordes →
fiche complète (titre, résumé 109 car., photo 330 px), repli recherche
« Oppède le vieux » → « Oppède », homonymie « Saint-Didier » →
« Saint-Didier (Vaucluse) », marché Bédoin (après sélection de son jour),
fermeture ✕, cache, bascule EN (requête en.wikipedia.org, contenu EN affiché),
hors ligne → message d'erreur clair jamais mis en cache puis recharge OK,
0 erreur JS. Régressions : test_clic_etapes 11/11, test_relief 11/11.

**2026-12-17 (6) : bump `style.css?v=6`, `i18n.js?v=4`,
`fiche3d.js?v=2`** (3 nouvelles fonctionnalités des fiches : vol caméra au
clic étiquette, bouton « Y aller », galerie photos).

Test « fiches plus » (2026-12-17, `test_fiche_plus.py`) : **26/26
vérifications OK** — vol caméra au clic sur une étiquette village (Gordes :
cam.position et ctrl.target à 0,0 unité de l'attendu) et au clic sur une
étiquette de marché (Sault le mercredi), bouton « Y aller » avec origine =
coordonnées hôtel et destination = coordonnées du village (testé Gordes et
Sault), traduction FR/EN du bouton, galerie Gordes (4 vignettes thumb.
wikimedia.org ≥ 400×300, chaque lien pointe vers l'image pleine, toutes
chargées), homonymie Roussillon → « Roussillon (Vaucluse) », hors ligne →
message clair puis rétablissement, 0 erreur console/page. Régressions
relancées le même jour, état final : test_fiche 21/21, test_clic_etapes
11/11, test_relief 11/11.

NB diagnostic (2026-12-17) : `test_clic_etapes.py` échouait par TimeoutError
30 s sur le clic de la 1ère étape de route2 (« Hôtel »). Ce n'était PAS un bug
d'appli : sous SwiftShader (~2 fps) les contrôles d'actionabilité Playwright
(dépendant du nombre d'images rendues) dépassaient le timeout par défaut, et
le poste de blocage changeait à chaque run. Prouvé par hit-test (l'étape est
bien au point de clic), clic JS direct (caméra bouge) et clic Playwright à
60 s (OK, clic reçu). Correction côté test uniquement : timeout 90 s sur les
deux clics, comme dans les autres tests de la carte.

## Lot 3 (2026-12-17/18) : git + villes + hauteurs 🏔️ + lightbox + 35 km

Bumps de cache : `style.css?v=8`, `i18n.js?v=6`, `marqueurs3d.js?v=5`,
`fiche3d.js?v=3`, `data-geo.js?v=2`, `geo3d.js?v=3`, `carte3d.js?v=5`.

- **git** : dépôt local initialisé (commit 98c2744, 65 fichiers) ; `.gitignore`
  exclut height.bin, backups, mnt_hd/, routes.js, __pycache__. Pas de remote
  pour l'instant ( question ouverte : pousser sur GitHub ou rester en local ).
- **Villes 🏙️** : 6 grandes villes dans la zone (Avignon 23,9 / Cavaillon
  10,5 / Carpentras 15,8 / Apt 24,2 / St-Rémy 26,1 / Orange 33,7 km de
  l'hôtel) — géocodées par `geocode.py` → `GEO_VILLES` dans data-geo.js ;
  rôle « ville » permanent, jamais masqué par les filtres de jours de marché.
- **Orange → disque 34→35 km** : `viewer\meta.json` rayon_px 3500 +
  `reconstruire_56km.py` RAYON_PX 3500 ; `_test_34km.py` à jour (assert
  Rdisc 35000, 12/12). La bande 34,5–35 km est un prolongement plat
  (clamp terrain3d.js elev) : acceptable, personne n'y habite.
- **Hauteurs 🏔️** : sous chaque étiquette de relief, la hauteur max
  (Ventoux 1 899 m, Luberon 669 m, Monts de Vaucluse 653 m, Alpilles 377 m) ;
  séparateur d'milliers FR espace / EN virgule.
- **Lightbox** : clic vignette galerie → overlay plein écran (plus de
  target=_blank ni de nouvel onglet) ; fermeture ✕ / clic fond / Échap.

Tests headless (tous OK, 0 erreur JS) : test_lightbox 12/12, test_villes
21/21, test_reliefs 7/7, test_fiche_plus 26/26, _test_34km 12/12.

NB décalage connu : l'origine monde = centre de la grille = coordonnées
Lambert-93 de l'hôtel codées en dur (reconstruire_56km.py), alors que
data-geo.js utilise les coordonnées Nominatim (43.919063/5.101885) :
~516 m d'écart constant entre les deux « hôtels ». Pré-existant (affecte
tous les marqueurs igualmente), non corrigé dans ce lot.