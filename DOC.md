# Rando-app — sentiers du coin sur relief 3D

Outil local pour Jo : visualiser les sentiers autour de l'hôtel La Font de Lauro
(Saumane-de-Vaucluse) en 3D, avec profil d'altitude, distance et dénivelé.
Relief = LiDAR HD IGN 0,5 m (**depuis le 2026-12-17 : disque 35 km** pour le
relief affiché — inclut Lourmarin, le vrai sommet du Mont Ventoux à 32 km et
Orange à 33,7 km ; le disque des sentiers reste à 34 km). **height.bin est la
version 10 m/pixel (6900×6900, 95,2 Mo) pour tenir sur GitHub Pages** (limite
100 Mo/fichier — surveiller à la publication) ; l'original 2,5 m (300 Mo) est
gardé dans `viewer\height_2.5m.backup.bin`, l'ancienne version 31 km dans
`viewer\height_31km.backup.bin` (+ `meta_31km.backup.json`, jamais écrasées).
**Le projet est sous git local** depuis le 2026-12-17 (commit initial 98c2744,
`.gitignore` exclut les gros binaires, mnt_hd/, routes.js). Sentiers = OpenStreetMap via Overpass API (gratuit, sans compte) — **depuis le
2026-12-17 découpés au même disque 34 km** (`telecharger_sentiers.py`,
`RAYON_M = 34000`) : la liste couvre Lourmarin, Sault, Bédoin et le Ventoux.

## Comment lancer

- **Utiliser l'outil** : double-clic sur `lancer_rando.bat` → navigateur ouvert
  sur http://localhost:8766/viewer/rando.html (petit serveur local obligatoire :
  le navigateur bloque le fetch de `height.bin` en file://).
- **Rafraîchir les sentiers** (quand OSM a changé, ou autre zone) : double-clic
  sur `mettre_sentiers_a_jour.bat` (~5 min au disque 34 km : la requête routes
  renvoie 74 537 voies), puis relancer le visualiseur.
  Le premier lancement installe les dépendances seules (numpy, requests, pyproj).

## Fichiers

| Fichier | Rôle |
|---|---|
| `lancer_rando.bat` | Lanceur : installe les dépendances, sert le dossier en HTTP (port 8766), ouvre rando.html |
| `mettre_sentiers_a_jour.bat` | Re-télécharge les sentiers (Overpass) + stats MNT → `viewer\sentiers.js` |
| `telecharger_sentiers.py` | Le downloader : Overpass → Lambert-93 → clipping disque 34 km → stats (distance, D+, altitudes) depuis le vrai height.bin |
| `requirements.txt` | numpy, requests, pyproj |
| `lancer_carte3d.bat` | Lanceur du sous-projet **carte-3d** (serveur port 8767 → http://localhost:8767/carte-3d/) |
| `carte-3d\` | Sous-projet « carte touristique 3D » (voir `carte-3d\DOC.md`) : villages, marchés, itinéraires sur le relief 3D + HUD boussole/altitude caméra + 4 étiquettes « grands reliefs » (Ventoux, Luberon ancré sur la crête ouest côté villages perchés, Monts de Vaucluse, Alpilles) + étapes d'itinéraire cliquables (clic = vol caméra vers le village) + **fiches Wikipedia des villages/marchés cliquables** (2026-12-17 : résumé + photo + article, repli recherche et homonymies gérés, cache, message propre hors ligne, puis le 2026-12-17 vol caméra au clic étiquette + bouton « Y aller » itinéraire Google Maps depuis l'hôtel + galerie photos de l'article) ; **lot 3 : 6 grandes villes 🏙️ (Avignon, Cavaillon, Carpentras, Apt, Saint-Rémy, Orange), hauteur max sous chaque 🏔️, lightbox de la galerie (plus de target=_blank), disque relief 34→35 km** ; **lot 4 (2026-12-18) : menu de gauche refondu au style « carte postale provençale » (papier crème, Georgia, terracotta/olive, angles droits, emojis supprimés — purement cosmétique)** ; **lot 5 (2026-12-18) : emojis 🏙️ retirés des étiquettes villes (nom seul), étiquette hôtel = vrai logo détouré (`carte-3d\logo-hotel.png`, extrait du logo A4 de l'hôtel), bandeau hôtel adouci crème/teal/terracotta au lieu du rouge** ; carte œnotouristique supprimée définitivement le 2026-12-17 |
| `viewer\rando.html` | Page de l'outil (référence les scripts avec `?v=N` à bumper à chaque modif JS) |
| `viewer\rando.js` | Chef d'orchestre : chargement height.bin (barre de progression), scène Three.js, sélection sentier, « Tous les sentiers », marqueur hôtel 3D animé (épinglon + anneau pulsant + faisceau), vols caméra **basés sur le temps réel** (`performance.now`, pas les images) |
| `viewer\navigation.js` | Déplacement libre au clavier (2026-12-16) : ZQSD/WASD (position physique des touches → les 2 claviers marchent) + flèches, déplacement relatif à la direction de la vue, vitesse ∝ distance caméra→cible, Maj = ×3, clamp 34 km autour de l'hôtel (2026-12-17), inactif quand on tape dans un champ de texte |
| `viewer\coordonnees.js` | Marqueurs GPS (2026-12-16) : double-clic sur le relief → épingle bleue + étiquette lat/lon + altitude ; clic sur une épingle → popup avec bouton 🗑 Supprimer. Conversion Lambert-93 → WGS84 par proj4 (vendorisé). Refus propre hors du disque (rayon lu dans `T3D.Rdisc`, dynamique : 34 km depuis le 2026-12-17) |
| `viewer\proj4.min.js` | proj4js 2.11.0 (UMD, 91 Ko), vendorisé en local (pas de CDN). Définition EPSG:2154 posée par coordonnees.js ; validé contre pyproj à ~1e-13° (précision machine) sur grille 165 points + 5 points de contrôle |
| `viewer\terrain3d.js` | Module T3D partagé : maillage depuis height.bin, palette hypsométrique, masque disque (fondu 1,2 km), `monde()` (E/N/alt → coordonnées 3D), `hauteure(E,N)` (altitude MNT à un point GPS), `yMonde(x,z)` (altitude monde d'un point monde), exagération, expose `E0/N0/Rdisc` |
| `viewer\liste.js` | Liste des sentiers : recherche + filtres Tous/Pédestre/VTT, clic = sélection. Classée en 2 groupes avec titres collants : « Monts de Vaucluse » (centroïde au nord de l'hôtel) / « Luberon » (sud). La recherche « ventoux »/« luberon » filtre par groupe ; titre masqué si groupe vide |
| `viewer\profil.js` | Profil d'altitude (canvas 2D) : survol = curseur, clic = vol caméra vers le point du sentier |
| `viewer\sentiers.js` | Données générées : `window.SENTIERS` = 1009 sentiers {nom, ref, type, reseau, distance_m, dplus_m, alt_min/max, massif ("ventoux"/"luberon"), pts[[E,N,alt]…]} — 2,7 Mo |
| `viewer\routes.js` | Données générées : `window.ROUTES` = 74 537 voies OSM (29 801 routes + 44 736 chemins), 38 Mo. **Non affiché depuis le 2026-12-16** (couche supprimée à la demande de Jo — trop dense pour ressembler aux sentiers) ; le downloader continue de le régénérer, la couche est réactivable. Fichier séparé pour garder sentiers.js léger |
| `viewer\height.bin` | Heightmap uint16, ligne 0 = nord. **Actuellement 6900×6900 @ 10 m, disque 34 km (95,2 Mo)** — reconstructé le 2026-12-17 pour inclure Lourmarin + le sommet du Ventoux, et tenir sur GitHub Pages (limite 100 Mo/fichier). L'original 12400×12400 @ 2,5 m (~300 Mo) : `height_2.5m.backup.bin` ; l'ancienne grille 31 km : `height_31km.backup.bin` |
| `viewer\height_2.5m.backup.bin`, `viewer\meta_2.5m.backup.json` | Copies de l'original 2,5 m (jamais écrasées par le script). Pour revenir en 2,5 m : copier les deux en `height.bin` / `meta.json` |
| `viewer\height_31km.backup.bin`, `viewer\meta_31km.backup.json` | Copie de la grille intermédiaire 31 km (jamais écrasée) |
| `viewer\reconstruire_56km.py` | Reconstruit height.bin + meta.json depuis `mnt_hd\` : mosaïque des dalles GeoTIFF 0,5 m → grille 6900×6900 @ 10 m (RAYON_PX 3500 depuis le lot 3). Reproductible (≈3 min) |
| `viewer\telecharger_dalles_56km.py` | Télécharge les dalles MNT IGN manquantes (WFS data.geopf.fr → url_mnt de chaque feature) dans `mnt_hd\`. Usage : `py telecharger_dalles_56km.py --liste` (reprise : seules les dalles absentes) |
| `viewer\mnt_hd\` | **3137 dalles GeoTIFF 0,5 m (46,7 Go)**, couverture complète du disque 34 km. Ne pas toucher `Rando\carte\mnt` (projet d'origine, lecture seule) |
| `viewer\dalles_manquantes_34km.json` | Liste des 645 dalles manquantes détectées (téléchargées le 2026-12-17 — conservée pour mémoire) |
| `viewer\downscale_terrain.py` | Fabrique la version allégée : downsample ×4 (moyenne blocs 4×4) de height.bin + mise à jour de meta.json. Réutilisable si un jour on repasse en 2,5 m ou qu'on change de facteur |
| `viewer\meta.json` | nx/ny, pas_m, xmin/xmax/ymin/ymax, hotel_px, emin/emax, rayon_px (**3500 = 35 km depuis le lot 3**) |
| `viewer\_test_34km.py` | Test headless des DEUX pages (carte-3d :8767 + rando :8766) : grille 6900×6900 Rdisc 35 km, marchés testés le jour de leur jour, 0 badge hors zone, 1009 sentiers. 12/12 OK (lot 3) |
| `viewer\points.js`, `viewer.html`, `viewer.js`, `three.min.js`, `OrbitControls.js` | repris de la base `Rando` (visualiseur TPI, non utilisé par rando.html sauf three/OrbitControls) |
| `plans\rando-app-sentiers.md`, `plans\routes-et-classement.md`, `plans\lissage-routes-boutons.md`, `plans\routes-courbes-et-relief.md`, `plans\label-vaucluse-suppression-routes.md`, `plans\navigation-libre.md`, `plans\coordonnees-gps.md`, `plans\lourmarin-56km.md`, `plans\carte3d-fiche-plus.md`, `plans\carte3d-lot3.md`, `plans\carte3d-menu-provencal.md`, `plans\carte3d-logos-villes.md` | Plans de tâches à cases (tous terminés ; derniers : carte3d-menu-provencal et carte3d-logos-villes le 2026-12-18) |

## Convention monde (important)

- Origine = hôtel (E 868 990,5 / N 6 315 105,7 Lambert-93), altitude h0 = 75 m.
- x = E − E0 (est = +x), z = −(N − N0) (nord = −z), y = (alt − h0) × exagération.
- height.bin : ligne 0 = nord (contraire à l'axis 3D, d'où le y inversé dans T3D).

## Choix techniques

- **Overpass** : seul `overpass-api.de` est fiable, et uniquement avec un header
  User-Agent (`Rando-app/1.0 (Jo@hoteldelafont.fr)`). Ordre des miroirs :
  api.de → private.coffee → kumi.systems.
- **Classement « Monts de Vaucluse » / « Luberon »** : règle géographique simple —
  centroïde du sentier au nord de l'hôtel = « Monts de Vaucluse » (657), au sud =
  « Luberon » (352). Le groupe nord correspond aux contreforts du parc du
  Monts de Vaucluse ; le vrai sommet du Ventoux était hors de l'ancien disque
  15 km (d'où le renommage, initialement « Mont Ventoux » par erreur).
  **Depuis le 2026-12-17 le disque fait 34 km partout** (relief 3D ET sentiers :
  `RAYON_M = 34000`, relancé le 2026-12-17 → 1009 sentiers, Lourmarin /
  Sault / Bédoin / Ventoux dans la liste).
- **Couche routes/chemins supprimée (2026-12-16)** : la donnée OSM brute contient
  des dizaines de milliers de voies (tout le réseau routier + cadastral) — aucun
  lissage ne peut la rendre visuelle comparable aux sentiers triés, la densité
  EST la donnée. Suppression à la demande de Jo ; `routes.js` reste sur disque
  et le downloader continue de le régénérer → réactivation possible sans
  re-télécharger.
- **Bug « tout droit / relief ignoré » (corrigé 2026-12-16)** : `ech_route()`
  ré-échantillonnait TOUTES les voies de <160 m à 2 points, jetant la vraie
  géométrie OSM (6-9 nœuds en médiane) → 52 % des voies en simple segment
  droit. Corrigé : les voies à ≤60 nœuds OSM conservent tous leurs nœuds
  (→ 9 % seulement à 2 pts, droites par nature dans la donnée). La
  densification 50 m + altitude MNT fait que le tracé Colle au relief
  (écart moyen mesuré 0,25 unité monde sur 249 000 sommets).
- **Marqueur hôtel** : épinglon 3D (cône pointe en bas + tête sphère) + anneau
  pulsant au sol + faisceau semi-transparent, ancré à l'origine monde (y=0 =
  altitude exacte de l'hôtel, indépendant du curseur d'exagération).
- **Marqueurs GPS (2026-12-16)** : double-clic = point sol trouvé par marching
  analytique le long du rayon caméra (pas 4 m près / 40 m loin, bissection 30
  itérations) via `T3D.yMonde` — aucune formule de hauteur dupliquée. Conversion
  Lambert-93 → WGS84 par **proj4js 2.11.0 vendorisé** (`proj4.min.js`, définition
  EPSG:2154 lat_1=44 lat_2=49) : écart contre pyproj = ~1e-13° (précision
  machine). Le premier « écart de 178 m » était un faux test (lat_2erronées).
  Clic sur une épingle = popup Supprimer (raycaster + repli proximité 20 px
  quand on est dézoomé) ; hors du disque (rayon lu dans `T3D.Rdisc` : 34 km) →
  refus propre avec message.
- **Cache navigateur agressif** : bumper le `?v=N` de chaque script JS modifié
  dans rando.html, sinon Edge sert l'ancienne version. (2026-12-17 : les fetch()
  de `meta.json`/`height.bin` dans viewer.js, rando.js et carte3d.js portent
  `cache: "no-store"` — c'était la cause de la zone 3D vide chez Jo : Edge
  servait d'anciennes données du cache.)
- **Vols caméra en temps réel** : `performance.now()` et non un compteur
  d'images (sinon un écran 30 Hz double la durée, et un onglet throttlé gèle l'anim).
- Stats MNT : échantillonnage tous les 25 m le long du tracé, lissage 3 points,
  D+ ignore les montées < 0,3 m (bruit du MNT).
- Types OSM demandés : hiking, foot, mtb, bike, bridleway, path. Dans la zone
  (disque 34 km) : 959 pédestres + 50 VTT (pas de « mixte »).

## Limites connues

- La zone 3D est un disque de **35 km** autour de l'hôtel depuis le lot 3 du
  2026-12-17 (34 km avant, élargi pour inclure Orange à 33,7 km) ; les sentiers
  sont découpés au disque de 34 km (un sentier plus long paraît donc plus
  court). Décalage ~516 m entre l'origine monde (Lambert-93 codé en dur dans
  reconstruire_56km.py) et les coordonnées Nominatim de l'hôtel dans
  `carte-3d\data-geo.js` : pré-existant, tous les marqueurs sont affectés
  également (l'échelle relative reste juste).
- ~9 % des voies de `routes.js` ont 2 points dans la donnée OSM elle-même :
  elles resteront droites si la couche routes est un jour réactivée, c'est la
  donnée source, pas l'outil.
- Certaines étiquettes OSM sont trompeuses (ex. « Traversée du Vercors Nord-Sud »
  = tracé local de 1,8 km).
- Fontaine-de-Vaucluse : accès piéton FERMÉ depuis mars 2024 (l'outil ne le dit pas).
- Pas encore de version Android (Capacitor plus tard, comme demandé).