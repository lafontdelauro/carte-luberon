# -*- coding: utf-8 -*-
# geocode.py — Géocode les lieux de la carte touristique 3D et produit data-geo.js.
#
# Source des coordonnées : Nominatim (OpenStreetMap), 1 requête/seconde (politique OSM).
# Source des altitudes   : API open-meteo (MNT SRTM 90 m), gratuite, sans clé.
#
# Usage : py geocode.py   (depuis la racine du projet Rando-app)
# Résultat : data-geo.js — variables GEO_VILLAGES, GEO_VILLES, GEO_MARCHES, GEO_AUTRES
#             { nom: { lat, lon } } en WGS84. Le navigateur convertira en
#             Lambert-93 avec proj4 (comme coordonnees.js du viewer).

import json
import time
import sys

import requests

# --- Lieux à géocoder ----------------------------------------------------
# query = recherche Nominatim ; la clé = nom affiché sur la carte.
VILLAGES = [
    ("Oppède le vieux",      "Oppède, Vaucluse, France"),
    ("Ménerbes",             "Ménerbes, Vaucluse, France"),
    ("Lacoste",              "Lacoste, Vaucluse, France"),
    ("Bonnieux",             "Bonnieux, Vaucluse, France"),
    ("Lourmarin",            "Lourmarin, Vaucluse, France"),
    ("Roussillon",           "Roussillon, Vaucluse, France"),
    ("Gordes",               "Gordes, Vaucluse, France"),
    ("Venasque",             "Venasque, Vaucluse, France"),
    ("Saint-Didier",         "Saint-Didier, Vaucluse, France"),
    ("L'Isle-sur-la-Sorgue", "L'Isle-sur-la-Sorgue, Vaucluse, France"),
    ("Fontaine-de-Vaucluse", "Fontaine-de-Vaucluse, Vaucluse, France"),
    ("Abbaye de Sénanque",   "Abbaye de Sénanque, Gordes, France"),
]

# Grandes villes de la zone (lot du 17/12/2026) : marqueurs permanents « ville »
# sur la carte 3D (rôle violet, étiquette 🏙️). Carpentras et Apt sont AUSSI dans
# MARCHES (ils ont un marché) : le doublon de marqueur est évité côté JS
# (marqueurs3d.js : aMarqueurPermanent).
VILLES = [
    ("Avignon",               "Avignon, Vaucluse, France"),
    ("Cavaillon",             "Cavaillon, Vaucluse, France"),
    ("Carpentras",            "Carpentras, Vaucluse, France"),
    ("Apt",                   "Apt, Vaucluse, France"),
    ("Saint-Rémy-de-Provence", "Saint-Rémy-de-Provence, Bouches-du-Rhône, France"),
    ("Orange",                "Orange, Vaucluse, France"),
]

MARCHES = [
    ("Carpentras",             "Carpentras, Vaucluse, France"),
    ("Velleron",               "Velleron, Vaucluse, France"),
    ("Pernes-les-Fontaines",   "Pernes-les-Fontaines, Vaucluse, France"),
    ("Le Thor",                "Le Thor, Vaucluse, France"),
    ("Châteauneuf-de-Gadagne", "Châteauneuf-de-Gadagne, Vaucluse, France"),
    ("Robion",                 "Robion, Vaucluse, France"),
    ("Apt",                    "Apt, Vaucluse, France"),
    ("Coustellet",             "Coustellet, Vaucluse, France"),
    ("Sault",                  "Sault, Vaucluse, France"),
    ("Bédoin",                 "Bédoin, Vaucluse, France"),
]

AUTRES = [
    ("Pont Julien", "Pont Julien, France"),
    ("Hôtel la font de lauro", "La font de Lauro, Saumane-de-Vaucluse, France"),
]

UA = {"User-Agent": "carte-3d-touristique-jo/1.0 (contact : compta.lafontdelauro@gmail.com)"}
NOMINATIM = "https://nominatim.openstreetmap.org/search"
OPEN_METEO = "https://api.open-meteo.com/v1/elevation"


def geocode(query):
    """Retourne (lat, lon) du 1er résultat Nominatim, ou None."""
    r = requests.get(NOMINATIM,
                     params={"q": query, "format": "json", "limit": 1},
                     headers=UA, timeout=30)
    r.raise_for_status()
    res = r.json()
    if not res:
        return None
    return float(res[0]["lat"]), float(res[0]["lon"])


def elevation(lat, lon):
    """Altitude (m) via open-meteo, ou None."""
    try:
        r = requests.get(OPEN_METEO, params={"latitude": lat, "longitude": lon},
                         headers=UA, timeout=30)
        r.raise_for_status()
        return r.json()["elevation"][0]
    except Exception:
        return None


def geocode_tous(lieux, libelle):
    out = {}
    for nom, query in lieux:
        try:
            pos = geocode(query)
        except Exception as e:
            print(f"  ERREUR {nom} : {e}")
            pos = None
        if pos is None:
            print(f"  INTROUVABLE : {nom}")
            out[nom] = None
            continue
        lat, lon = pos
        alt = elevation(lat, lon)
        out[nom] = {"lat": round(lat, 6), "lon": round(lon, 6), "alt": alt}
        print(f"  OK {nom:26s} lat={lat:.5f} lon={lon:.5f} alt={alt} m")
        time.sleep(1.1)   # politique Nominatim : max 1 req/s
    return out


def js_table(nom_var, donnees):
    lignes = [f"var {nom_var} = {{"]
    for nom, v in donnees.items():
        if v is None:
            lignes.append(f'    "{nom}": null,')
        else:
            lignes.append(
                f'    "{nom}": {{ lat: {v["lat"]}, lon: {v["lon"]}, alt: {v["alt"]} }},')
    lignes.append("};")
    return "\n".join(lignes)


def main():
    print("Géocodage des villages…")
    villages = geocode_tous(VILLAGES, "villages")
    print("Géocodage des grandes villes…")
    villes = geocode_tous(VILLES, "villes")
    print("Géocodage des villes de marché…")
    marches = geocode_tous(MARCHES, "marches")
    print("Géocodage des autres points…")
    autres = geocode_tous(AUTRES, "autres")

    corps = (
        "// ============================================================\n"
        "// COORDONNÉES GÉOGRADIQUES (WGS84) — produites par geocode.py le "
        + time.strftime("%Y-%m-%d") + "\n"
        "// Source : Nominatim (OpenStreetMap) ; altitudes : open-meteo.\n"
        "// Ne pas éditer à la main : relancer geocode.py pour régénérer.\n"
        "// ============================================================\n\n"
        + js_table("GEO_VILLAGES", villages) + "\n\n"
        + js_table("GEO_VILLES", villes) + "\n\n"
        + js_table("GEO_MARCHES", marches) + "\n\n"
        + js_table("GEO_AUTRES", autres) + "\n"
    )
    with open("data-geo.js", "w", encoding="utf-8") as f:
        f.write(corps)
    n_manquant = sum(1 for d in (villages, villes, marches, autres)
                     for v in d.values() if v is None)
    print(f"\ndata-geo.js écrit. Lieux manquants : {n_manquant}")
    if n_manquant:
        sys.exit(1)


if __name__ == "__main__":
    main()