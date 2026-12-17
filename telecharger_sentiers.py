"""Télécharge les sentiers ET les routes OSM (Overpass) autour de l'hôtel.

Sorties :
 - viewer\\sentiers.js (window.SENTIERS) : sentiers + stats + groupe
   (« ventoux » = nord de l'hôtel, « luberon » = sud)
 - viewer\\routes.js (window.ROUTES) : routes et chemins (géométrie simplifiée)
 - géométrie en Lambert-93 (E/N), échantillonnée depuis le vrai MNT (height.bin)

Usage : python telecharger_sentiers.py
"""
import json
import sys
import time
from pathlib import Path

import numpy as np
import requests
from pyproj import Transformer

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ICI = Path(__file__).resolve().parent
VIEW = ICI / "viewer"

LAT0, LON0 = 43.9146913, 5.1040512   # hôtel La Font de Lauro
RAYON_M = 34000                        # disque 34 km (2026-12-17 : comme le relief)
MIRRORS = [
    "https://overpass-api.de/api/interpreter",      # le seul fiable (avec User-Agent)
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

QUERY = (
    '[out:json][timeout:240];'
    f'rel(around:{RAYON_M},{LAT0},{LON0})["route"~'
    '"hiking|foot|mtb|bike|bridleway|path"];'
    'out geom;'
)

# Routes et chemins : ways tagués highway. On exclut service/residential
# (trop nombreux en ville, inutiles pour la rando) pour limiter la taille.
QUERY_ROUTES = (
    '[out:json][timeout:300];'
    f'way(around:{RAYON_M},{LAT0},{LON0})["highway"~'
    '"^(trunk|primary|secondary|tertiary|unclassified'
    '|track|path|bridleway|steps)$"];'
    'out geom;'
)

PAS_ROUTE_M = 80.0    # échantillonnage des routes le long de la polyline (m)
MAX_PTS_ROUTE = 60    # nombre max de points par route (limite la taille du fichier)


def overpass(query: str) -> dict:
    """Envoie la requête aux miroirs Overpass avec backoff exponentiel."""
    last = None
    for miroir in MIRRORS:
        attente = 5
        for essai in range(1, 4):
            try:
                print(f"  essai {essai} : {miroir}", flush=True)
                r = requests.post(
                    miroir,
                    data={"data": query},
                    headers={
                        "Content-Type": "application/x-www-form-urlencoded",
                        "User-Agent": "Rando-app/1.0 (Jo@hoteldelafont.fr)",
                    },
                    timeout=300,
                )
                if r.status_code == 200:
                    return r.json()
                last = f"HTTP {r.status_code} : {r.text[:120]}"
            except Exception as e:  # noqa: BLE001
                last = repr(e)[:160]
            print(f"    échec ({last}) — attente {attente} s", flush=True)
            time.sleep(attente)
            attente *= 2
    raise SystemExit(f"Tous les miroirs Overpass ont échoué : {last}")


def chaine_geometrie(rel: dict):
    """Concatène les géométries des ways d'une relation en une polyline (E, N)."""
    tr = Transformer.from_crs("EPSG:4326", "EPSG:2154", always_xy=True)
    pts = []
    for m in rel.get("members", []):
        geo = m.get("geometry")
        if not geo:
            continue
        seg = [tr.transform(p["lon"], p["lat"]) for p in geo]
        if pts:
            # continuité : on inverse le segment si besoin pour raccorder
            if _d(pts[-1], seg[0]) > _d(pts[-1], seg[-1]):
                seg.reverse()
            pts.extend(seg[1:])
        else:
            pts.extend(seg)
    # déduplication des points conséquativement identiques
    clean = []
    for p in pts:
        if not clean or _d(clean[-1], p) > 0.5:
            clean.append(p)
    return clean


def _d(a, b):
    return ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5


def clip_disque(pts, he, hn):
    """Garde les points dans le disque RAYON_M ; renvoie la plus longue portion continue."""
    dans = [(_d((p[0], p[1]), (he, hn)) <= RAYON_M + 250) for p in pts]
    if not any(dans):
        return []
    meilleur, debut, cur = [], None, 0
    runs = []
    for i, d in enumerate(dans):
        if d and cur == 0:
            debut = i
        if d:
            cur += 1
        elif cur:
            runs.append((debut, i))
            cur = 0
    if cur:
        runs.append((debut, len(dans)))
    a, b = max(runs, key=lambda r: r[1] - r[0])
    return pts[a:b]


def stats_sentier(pts, H, meta, pas):
    """Distance cumulative + D+ (échantillenné 25 m, lissé) + altitudes."""
    if len(pts) < 2:
        return None
    xy = np.array(pts)
    # échantillonnage régulier ~25 m le long de la polyline
    seg = np.hypot(np.diff(xy[:, 0]), np.diff(xy[:, 1]))
    cum = np.concatenate([[0.0], np.cumsum(seg)])
    long = float(cum[-1])
    n = max(int(long / 25.0), 2)
    t = np.linspace(0.0, long, n)
    ex = np.interp(t, cum, xy[:, 0])
    ny_ = np.interp(t, cum, xy[:, 1])
    # altitude MNT (row 0 = nord)
    col = np.clip(((ex - meta["xmin"]) / pas).astype(int), 0, meta["nx"] - 1)
    row = np.clip(((meta["ymax"] - ny_) / pas).astype(int), 0, meta["ny"] - 1)
    h = H[row, col].astype(np.float64)
    alt = meta["emin"] + h / 65535.0 * (meta["emax"] - meta["emin"])
    # lissage 3 points puis D+ (en ignorant les montées < 0,3 m : bruit GPS)
    lisse = np.convolve(alt, np.ones(3) / 3.0, mode="same")
    d = np.diff(lisse)
    dplus = float(d[d > 0.3].sum())
    pts_res = list(zip(ex.tolist(), ny_.tolist()))
    return {"longueur": long, "dplus": dplus,
            "alt_min": float(alt.min()), "alt_max": float(alt.max()),
            "pts_res": pts_res, "alt": alt}


def simplifier(pts, alt, pas_min=30.0):
    """ Sous-échantillonne la polyline en gardant ~pas_min entre points."""
    keep = [0]
    for i in range(1, len(pts) - 1):
        if _d(pts[i], pts[keep[-1]]) >= pas_min:
            keep.append(i)
    keep.append(len(pts) - 1)
    return [[round(pts[i][0], 1), round(pts[i][1], 1), round(float(alt[i]), 1)]
            for i in keep]


def ech_route(pts, H, meta, pas, pas_m=PAS_ROUTE_M, max_pts=MAX_PTS_ROUTE):
    """Conserve la vraie géométrie OSM d'une voie et relève l'altitude MNT.

    Si la voie a au plus max_pts nœuds, TOUS sont conservés (ce sont les
    courbes réelles d'OSM ; l'ancien ré-échantillonnage tous les 80 m les
    transformait en ligne droite). Seules les voies très longues (> max_pts
    nœuds) sont ré-échantillonnées. Renvoie ([[E, N, alt], ...], longueur_m).
    """
    if len(pts) < 2:
        return [], 0.0
    xy = np.array(pts)
    if len(pts) > max_pts:
        seg = np.hypot(np.diff(xy[:, 0]), np.diff(xy[:, 1]))
        cum = np.concatenate([[0.0], np.cumsum(seg)])
        long = float(cum[-1])
        t = np.linspace(0.0, long, max_pts)
        ex = np.interp(t, cum, xy[:, 0])
        ny_ = np.interp(t, cum, xy[:, 1])
    else:
        ex, ny_ = xy[:, 0], xy[:, 1]
        long = 0.0
        for i in range(1, len(xy)):
            long += float(np.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]))
    col = np.clip(((ex - meta["xmin"]) / pas).astype(int), 0, meta["nx"] - 1)
    row = np.clip(((meta["ymax"] - ny_) / pas).astype(int), 0, meta["ny"] - 1)
    h = H[row, col].astype(np.float64)
    alt = meta["emin"] + h / 65535.0 * (meta["emax"] - meta["emin"])
    pts_res = [[round(float(a), 1), round(float(b), 1), round(float(c), 1)]
               for a, b, c in zip(ex, ny_, alt)]
    return pts_res, long


def telecharger_routes(H, meta, pas, he, hn):
    """Télécharge routes et chemins (ways highway) et renvoie la liste simplifiée.

    Échoue bruyamment (SystemExit via overpass) si tous les miroirs tombent ;
    l'appelant décide alors de continuer sans routes.
    """
    print(f"Requête Overpass (routes et chemins, {RAYON_M/1000:.0f} km)…", flush=True)
    data = overpass(QUERY_ROUTES)
    ways = [e for e in data.get("elements", []) if e.get("type") == "way"]
    print(f"  {len(ways)} ways reçus", flush=True)
    tr = Transformer.from_crs("EPSG:4326", "EPSG:2154", always_xy=True)
    GR = {"trunk", "primary", "secondary", "tertiary", "unclassified"}
    routes = []
    for w in ways:
        tags = w.get("tags", {})
        geo = w.get("geometry") or []
        if len(geo) < 2:
            continue
        pts = clip_disque([tr.transform(p["lon"], p["lat"]) for p in geo], he, hn)
        if len(pts) < 2:
            continue
        pts_r, long = ech_route(pts, H, meta, pas)
        if len(pts_r) < 2:
            continue
        routes.append({"id": w["id"], "nom": tags.get("name", ""),
                       "hwy": tags.get("highway", ""),
                       "groupe": "route" if tags.get("highway") in GR else "chemin",
                       "longueur_m": round(long), "pts": pts_r})
    routes.sort(key=lambda r: (r["groupe"] != "route", -r["longueur_m"]))
    return routes


def type_sentier(tags: dict) -> str:
    route = tags.get("route", "")
    nom = (tags.get("name", "") + " " + tags.get("ref", "")).lower()
    if route in ("mtb", "bike") or "vtt" in nom or tags.get("network") == "rcn":
        return "VTT"
    if route == "bridleway":
        return "mixte"
    return "pédestre"


def main():
    print(f"Requête Overpass (sentiers autour de l'hôtel, {RAYON_M/1000:.0f} km)…", flush=True)
    data = overpass(QUERY)
    rels = [e for e in data.get("elements", []) if e.get("type") == "relation"]
    print(f"  {len(rels)} relations reçues", flush=True)

    meta = json.loads((VIEW / "meta.json").read_text(encoding="utf-8"))
    H = np.memmap(VIEW / "height.bin", dtype="<u2", mode="r",
                  shape=(meta["ny"], meta["nx"]))
    pas = meta["pas_m"]
    he = meta["xmin"] + meta["hotel_px"][0] * pas
    hn = meta["ymax"] - meta["hotel_px"][1] * pas

    sentiers = []
    for rel in rels:
        tags = rel.get("tags", {})
        nom = tags.get("name") or tags.get("ref") or ""
        pts = clip_disque(chaine_geometrie(rel), he, hn)
        st = stats_sentier(pts, H, meta, pas)
        if not st or st["longueur"] < 200:
            continue
        if not nom and st["longueur"] < 1000:
            continue  # fragments sans nom trop courts : inutiles dans la liste
        pts_s = simplifier(st["pts_res"], st["alt"])
        # Groupe géographique : centroïde au nord de l'hôtel = « Monts de Vaucluse »,
        # au sud = « Luberon » (pas de vide naturel dans les données : c'est la
        # règle la plus simple à expliquer).
        cn = sum(p[1] for p in pts_s) / len(pts_s)
        sentiers.append({
            "id": rel["id"],
            "nom": nom or "(sans nom)",
            "ref": tags.get("ref", ""),
            "type": type_sentier(tags),
            "massif": "ventoux" if cn > hn else "luberon",
            "reseau": tags.get("network", ""),
            "sac_scale": tags.get("sac_scale", ""),
            "distance_m": round(st["longueur"]),
            "dplus_m": round(st["dplus"]),
            "alt_min": round(st["alt_min"], 1),
            "alt_max": round(st["alt_max"], 1),
            "nb_pts": len(pts_s),
            "pts": pts_s,
        })

    sentiers.sort(key=lambda s: (s["massif"] != "ventoux", s["type"] != "pédestre",
                                 -s["distance_m"]))
    out = {"genere_le": time.strftime("%Y-%m-%d %H:%M"),
           "hotel": {"E": round(he, 1), "N": round(hn, 1)},
           "sentiers": sentiers}
    (VIEW / "sentiers.js").write_text(
        "window.SENTIERS = " + json.dumps(out, ensure_ascii=False) + ";\n",
        encoding="utf-8")
    taille = (VIEW / "sentiers.js").stat().st_size / 1e6
    nb_v = sum(1 for s in sentiers if s["massif"] == "ventoux")
    print(f"sentiers.js écrit : {taille:.1f} Mo — "
          f"{len(sentiers)} sentiers ({nb_v} Monts de Vaucluse / "
          f"{len(sentiers) - nb_v} Luberon)")
    for s in sentiers[:25]:
        print(f"  [{s['type']:^8}] {s['nom'][:50]:<50} "
              f"{s['distance_m']/1000:6.1f} km  D+ {s['dplus_m']:>5} m")

    # ---- Routes et chemins : 2e requête. Si elle échoue, sentiers.js est
    #      déjà écrit et intact : on prévient au lieu de tout perdre. ----
    try:
        routes = telecharger_routes(H, meta, pas, he, hn)
    except (Exception, SystemExit) as e:  # noqa: BLE001
        print(f"⚠ Requête routes échouée : {e}")
        print("  sentiers.js est intact — relance le script pour réessayer.")
        return
    out_r = {"genere_le": time.strftime("%Y-%m-%d %H:%M"), "routes": routes}
    (VIEW / "routes.js").write_text(
        "window.ROUTES = " + json.dumps(out_r, ensure_ascii=False) + ";\n",
        encoding="utf-8")
    taille_r = (VIEW / "routes.js").stat().st_size / 1e6
    nb_r = sum(1 for r in routes if r["groupe"] == "route")
    print(f"routes.js écrit : {taille_r:.1f} Mo — "
          f"{len(routes)} voies ({nb_r} routes, {len(routes) - nb_r} chemins)")


if __name__ == "__main__":
    main()