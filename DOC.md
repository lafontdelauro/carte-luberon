# Rando-app — sentiers du coin + carte touristique 3D (relief LiDAR HD)

Outils pour Jo : **① sentiers** autour de l'hôtel La Font de Lauro
(Saumane-de-Vaucluse) en 3D avec profil d'altitude ; **② carte touristique 3D**
(villages, marchés, itinéraires, fiches Wikipedia) depuis le 2026-12-18 **à la
racine du projet** (avant : sous-dossier `carte-3d/`, désormais supprimé).
Relief = LiDAR HD IGN (**disque 35 km** pour le relief affiché — inclut
Lourmarin, le vrai sommet du Mont Ventoux à 32 km et Orange à 33,7 km ; le
disque des sentiers reste à 34 km). **height.bin = version 10 m/pixel
(6900×6900, 95,2 Mo) pour tenir sur GitHub Pages** (limite 100 Mo/fichier) ;
l'original 2,5 m (300 Mo) est dans `viewer\height_2.5m.backup.bin`, l'ancienne
version 31 km dans `viewer\height_31km.backup.bin` (+ meta, jamais écrasées).
**En ligne** : https://lafontdelauro.github.io/carte-luberon/ = la carte 3D
(remplace l'ancienne carte 2D œnotourisme ; push force accepté par Jo le
2026-12-18). Chaque visite télécharge ~95 Mo de relief → visiteur averti.
Sentiers = OpenStreetMap via Overpass API (gratuit, sans compte), découpés au
disque 34 km (`telecharger_sentiers.py`, `RAYON_M = 34000`).

## Comment lancer

- **Sentiers** : double-clic sur `lancer_rando.bat` → http://localhost:8766/viewer/rando.html.
- **Carte touristique 3D** : double-clic sur `lancer_carte3d.bat` →
  http://localhost:8767/ (index.html à la racine). Premier affichage : ~95 Mo
  de relief à charger (barre de progression).
- **Rafraîchir les sentiers** : `mettre_sentiers_a_jour.bat` (~5 min).
- Le HTTP local est **obligatoire** : le navigateur bloque le fetch de
  `height.bin` en file://.

## Fichiers — carte touristique 3D (à la racine)

| Fichier | Rôle |
|---|---|
| `index.html` | Page unique : sidebar (langue, itinéraires, marchés, téléchargements) + conteneur `#map` (3D) avec HUD `#hud` (boussole + altitude caméra) et fiche Wikipedia `#fiche`. **Ordre des scripts en fin de body important** : data-reliefs.js AVANT geo3d.js, carte3d.js EN DERNIER. Références aux modules viewer en `viewer/...` (depuis le 2026-12-18, plus `../viewer/`). Cache-busters `?v=N` à bumper à chaque modif. |
| `carte3d.js` | Chef d'orchestre 3D : charge `viewer/meta.json` + `viewer/height.bin` (fetch no-store), init T3D, scène/caméra/contrôles, boucle de rendu, **brouillard adapté au zoom** (voir Historique), `majHud()`, masquage de `#chargement`, flèches tactiles `#nav-fleches` (KeyboardEvent synthétiques → navigation.js). ⚠️ 299 lignes : à la limite des 300, découper en modules au prochain ajout. |
| `geo3d.js` | Conversions GPS ↔ monde : WGS84 → Lambert-93 (proj4, ordre [lon, lat], EPSG:2154) → monde T3D. API : `geoByName()`, `worldPos()`, `inZone()`, `outsideBadge()`. Alias « Hôtel » → « Hôtel la font de lauro ». |
| `marqueurs3d.js` | Marqueurs 3D : cônes villages/marchés/hôtel/villes/reliefs + étiquettes HTML `.lbl3d` projetées. Étiquettes village/marché/ville cliquables (`.lbl-cliquable` + data-nom). Étiquettes relief 🏔️ jamais masquées, sous-ligne `.lbl-alt` (hauteur max). Étiquettes villes = nom seul (lot 5). Étiquette hôtel = `<img logo-hotel.png>`. |
| `fiche3d.js` | Fiches villages/marchés façon Google Maps (Wikipedia FR/EN sans clé) : REST summary, repli recherche, homonymies, cache mémoire, anti-course, bouton « 🚗 Y aller » (itinéraire Google Maps depuis l'hôtel), galerie photos JPEG ≥ 400×300 → lightbox plein écran (✕ / fond / Échap). |
| `panneaux3d.js` | Sidebar : sélection d'itinéraire (étapes cliquables → vol caméra 1,2 s) + jour de marché (marchés du jour ; Sault/Bédoin sans coords n'apparaissent que ce jour-là). Délégation d'événements posée une seule fois. |
| `itineraires3d.js` | Itinéraires « Luberon » / « Monts de Vaucluse » : segments densifiés (~50 m) drapés sur le relief. Pas de snapping routes. |
| `i18n.js` | FR/EN : dictionnaire + `applyLang()` ; `refreshLangPanels()` appelle `rafraichirFicheLangue()` et `refreshReliefAlts()`. Emojis du menu supprimés (lot 4) ; emojis des fiches Wikipedia volontairement gardés (en attente confirmation Jo). |
| `data.js` | Données touristiques : 2 itinéraires (waypoints nommés), marchés par jour. |
| `data-geo.js` | **Généré par `geocode.py`** : GEO_VILLAGES (12), GEO_MARCHES (10), GEO_AUTRES, GEO_VILLES (6). Ne pas éditer à la main. |
| `data-reliefs.js` | **Écrit à la main** : 4 grands reliefs ancrés sur coordonnées vérifiées par reverse geocoding (Ventoux 1899 m, Luberon 669 m crête ouest côté villages perchés, Monts de Vaucluse 653 m, Alpilles 377 m). |
| `geocode.py` | Régénération de data-geo.js : Nominatim (1 req/s) + altitudes open-meteo. Usage : `py geocode.py` depuis la racine. |
| `style.css` | Chartre « carte postale provençale » (lot 4) : papier crème #f7f1e3, Georgia, terracotta #b5542a / olive #6b7a3f, angles droits. **NB test : textes via `textContent` (pas `innerText`, qui applique l'uppercase CSS).** |
| `logo.png`, `logo-hotel.png`, `carte_luberon.jpg`, `plan luberon.pdf` | Visuels + téléchargements (bouton « Télécharger »). logo-hotel.png = logo hôtel détouré (lot 5). |

## Fichiers — outil sentiers + modules 3D (`viewer\`)

| Fichier | Rôle |
|---|---|
| `viewer\rando.html` / `rando.js` | Page sentiers : chargement height.bin (barre), scène Three.js, sélection sentier, « Tous les sentiers », marqueur hôtel 3D animé, vols caméra en temps réel (`performance.now`). |
| `viewer\navigation.js` | Déplacement libre ZQSD/WASD + flèches, clamp 34 km. |
| `viewer\coordonnees.js` | Marqueurs GPS par double-clic (marching analytique via `T3D.yMonde`), popup Supprimer, conversion Lambert-93 → WGS84 (proj4). |
| `viewer\terrain3d.js` | Module T3D partagé : maillage height.bin, palette hypsométrique, masque disque, `monde()`, `hauteure()`, `yMonde()`, exagération, `E0/N0/Rdisc`. Utilisé par les DEUX pages. |
| `viewer\liste.js`, `profil.js` | Liste des sentiers (recherche + filtres, groupes « Monts de Vaucluse »/« Luberon ») ; profil d'altitude canvas (survol = curseur, clic = vol caméra). |
| `viewer\sentiers.js` | Données générées : 1009 sentiers {nom, ref, type, distance, D+, alt, massif, pts} — 2,7 Mo. |
| `viewer\routes.js` | 74 537 voies OSM (38 Mo). **Non affiché** depuis le 2026-12-16 (trop dense) ; réactivable. |
| `viewer\height.bin` + `meta.json` | Heightmap uint16 ligne 0 = nord, 6900×6900 @ 10 m, disque 35 km (rayon_px 3500). **Inclus dans le dépôt GitHub depuis le 2026-12-18.** |
| `viewer\height_*.backup.bin`, `meta_*.backup.json` | Copies 2,5 m et 31 km (jamais écrasées). |
| `viewer\reconstruire_56km.py` | Reconstruit height.bin + meta.json depuis `mnt_hd\` (RAYON_PX 3500). Reproductible (≈3 min). |
| `viewer\telecharger_dalles_56km.py`, `viewer\mnt_hd\` | Télécharge les dalles MNT IGN manquantes ; 3137 dalles 0,5 m (46,7 Go) = couverture disque 34 km. Ne pas toucher `Rando\carte\mnt`. |
| `viewer\downscale_terrain.py`, `viewer\dalles_manquantes_34km.json` | Allègement ×4 si besoin ; liste mémorielle. |
| `viewer\_test_34km.py` | Test headless des DEUX pages (carte 3D :8767 URL `/` + rando :8766) : grille, marchés du jour, 0 badge hors zone, 1009 sentiers, 0 erreur console. |
| `viewer\_test_mobile.py` | Test tactile mobile (390×844, `has_touch`) : 1 doigt = tourne la vue (défaut OrbitControls), maintien flèche ↑ déplace la caméra, tap ferme le menu, pas de clé fantôme au relâchement, **brouillard adapté au zoom** (near = 1,2 × distance caméra→cible ; dézoom HUD ~10 000 m → centre de l'écran < 40 % bleu ciel ; zoom serré → near reste 9 000), régression desktop. 22 vérifications. Démarre son propre serveur sur le port 8791. |
| `viewer\proj4.min.js`, `three.min.js`, `OrbitControls.js`, `points.js`, `viewer.html`, `viewer.js` | Vendorisés / repris de la base `Rando`. |
| `telecharger_sentiers.py`, `requirements.txt`, `lancer_*.bat`, `mettre_sentiers_a_jour.bat` | Downloader Overpass + lanceurs. |
| `plans\*.md` | Plans de tâches à cases (tous terminés). |

## Convention monde (important)

- Origine = hôtel (E 868 990,5 / N 6 315 105,7 Lambert-93), altitude h0 = 75 m.
- x = E − E0 (est = +x), z = −(N − N0) (nord = −z), y = (alt − h0) × exagération.
- height.bin : ligne 0 = nord (contraire à l'axe 3D, d'où le y inversé dans T3D).

## Choix techniques

- **Overpass** : seul `overpass-api.de` est fiable, avec header User-Agent
  (`Rando-app/1.0 (Jo@hoteldelafont.fr)`). Miroirs : api.de → private.coffee → kumi.systems.
- **Classement sentiers** : centroïde au nord de l'hôtel = « Monts de Vaucluse »
  (657), au sud = « Luberon » (352). Disque 34 km partout (sentiers + relief 35 km).
- **Couche routes supprimée (2026-12-16)** : la densité OSM EST la donnée, aucun
  lissage ne la rend comparable aux sentiers triés. routes.js reste régénéré.
- **Bug « tout droit » (corrigé 2026-12-16)** : `ech_route()` jetait la vraie
  géométrie OSM des voies <160 m ; corrigé (voies ≤60 nœuds conservent tous leurs nœuds).
- **Marqueur hôtel** : épinglon 3D + anneau pulsant + faisceau, ancré à l'origine
  monde (y=0 = altitude exacte, indépendant du curseur d'exagération).
- **proj4js 2.11.0 vendorisé** (EPSG:2154 lat_1=44 lat_2=49) : écart vs pyproj
  ~1e-13° (précision machine). Le premier « écart de 178 m » était un faux test.
- **Cache navigateur agressif** : bumper le `?v=N` de chaque script JS modifié ;
  les fetch() de meta.json/height.bin portent `cache: "no-store"`.
- **Vols caméra en temps réel** : `performance.now()` (pas un compteur d'images).
- **HUD** : boussole (azimut de vue) + altitude caméra (`T3D.h0 + cam.position.y / exag`, style Google Earth).
- **Étiquettes 3D = HTML projeté** (pas de sprites) : lisibles, traduisibles.
- **Œnotourisme supprimé définitivement le 2026-12-17** (carte Leaflet, 59 adresses).
- **Stats MNT** : échantillonnage tous les 25 m, lissage 3 pts, D+ ignore < 0,3 m.

## Publication GitHub Pages

- Dépôt : `lafontdelauro/carte-luberon` (public). **2026-12-18 : le contenu a
  été remplacé par la carte 3D** (push force accepté par Jo) ; URL =
  https://lafontdelauro.github.io/carte-luberon/ ( carte à la racine, option 2).
- `viewer/height.bin` (95,2 Mo) est **poussé dans le dépôt** (< limite 100
  Mo/fichier) : ~95 Mo téléchargés par visiteur. `.gitignore` ne l'exclut plus.
- `.nojekyll` présent : Jekyll ne doit pas filtrer les fichiers `_test_*` etc.
- Exclus du git : `viewer/height_*.backup.bin`, `viewer/mnt_hd/` (46,7 Go),
  `viewer/routes.js` (38 Mo), `__pycache__/`, `*.pyc`.
- Mise à jour en ligne : commit + `git push origin main` (GCM → fenêtre
  navigateur GitHub au premier push).

## Limites connues

- Zone 3D = disque **35 km** (34 km avant le lot 3, élargi pour Orange) ; sentiers
  découpés au disque 34 km (un sentier plus long paraît donc plus court). Bande
  34,5–35 km = prolongement plat (clamp terrain3d.js), acceptable.
- Décalage ~516 m entre l'origine monde (Lambert-93 codée en dur dans
  reconstruire_56km.py) et les coordonnées Nominatim de l'hôtel dans data-geo.js :
  pré-existant, tous les marqueurs affectés également (échelle relative juste).
- ~9 % des voies de routes.js ont 2 points dans la donnée OSM elle-même.
- Certaines étiquettes OSM sont trompeuses (ex. « Traversée du Vercors Nord-Sud »
  = tracé local de 1,8 km).
- Fontaine-de-Vaucluse : accès piéton FERMÉ depuis mars 2024 (l'outil ne le dit pas).
- Pas encore de version Android (Capacitor plus tard, comme demandé).

## Historique des lots (résumé)

- **Lot 3 (2026-12-17)** : git local initial (98c2744) ; 6 grandes villes ; disque
  34→35 km ; hauteurs 🏔️ ; lightbox galerie. Tests : lightbox 12/12, villes 21/21,
  reliefs 7/7, fiche_plus 26/26, _test_34km 12/12.
- **Lot 4 (2026-12-18)** : menu « carte postale provençale » (cosmétique). 21/21.
- **Lot 5 (2026-12-18)** : emojis 🏙️ retirés des étiquettes villes ; étiquette
  hôtel = vrai logo détouré ; bandeau adouci crème/teal/terracotta. 14/14 +
  régressions vertes. Bumps : style.css v=10, i18n.js v=7, marqueurs3d.js v=6.
- **Push GitHub (2026-12-18)** : carte 3D déplacée à la racine, paths `viewer/`,
  height.bin inclus, `.nojekyll` → voir `plans\push-github.md`.
- **Mobile tactile (2026-12-18)** : 1 doigt = déplacer la carte comme Google Maps
  (`ctrl.touches.ONE = THREE.TOUCH.PAN` dans carte3d.js) ; tap court sur la carte
  ferme la sidebar (≤ 768 px, < 12 px et < 400 ms) ; `touch-action: none` sur le
  canvas ; hook `window.__carte3d` pour les tests. Bumps : carte3d.js v=7,
  style.css v=11. Tests : _test_mobile 10/10 + _test_34km 12/12.
- **Flèches à l'écran (2026-12-18)** : retour au tactile d'origine (1 doigt =
  TOURNER, défaut OrbitControls ; la ligne `ctrl.touches.ONE` a été retirée) ;
  cluster 4 flèches `#nav-fleches` en bas droite = équivalent des touches fléchées
  du clavier : chaque bouton envoie un `KeyboardEvent` synthétique (attribut
  `data-code` : ArrowUp/Down/Left/Right) à `window`, donc `viewer/navigation.js`
  (inchangé, partagé avec rando.html) déplace la caméra à l'identique — maintien =
  déplacement continu. Style terracotta/angles droits comme le bouton ☰.
  Bumps : carte3d.js v=8, style.css v=12. Tests : _test_mobile 18/18 +
  _test_34km 12/12. Voir `plans\fleches-navigation.md`.
- **Brouillard bleu (2026-12-18)** : sur mobile, dézoomer (HUD ~10 000 m) noyait
  tout le relief dans le bleu du ciel. Cause : `scene.fog` fixe 9 000→45 000
  (unités monde), alors que la dézoom pincé place le sol à 30 000–42 000 unités
  (le HUD affiche `h0 + y/exag`, donc « 10 000 m HUD » ≈ 30 000 unités monde).
  Correctif dans `boucle()` (carte3d.js) : `fog.near = max(9000, 1,2 × distance
  caméra→cible)`, `fog.far = near + 36 000` → le voile bleu suit le zoom ; zoom
  serré : comportement inchangé (min 9 000), brume d'horizon conservée. Bump :
  carte3d.js v=9. Hook `window.__carte3d` expose aussi `scene` pour les tests.
  Tests : _test_mobile 22/22 (dont 4 nouveaux sur le fog) + _test_34km 12/12.
  Voir `plans\brouillard-bleu.md`. NB : rando.html/viewer.html ont le même fog
  fixe (hors périmètre, page locale uniquement).