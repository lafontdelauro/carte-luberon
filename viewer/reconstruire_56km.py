# -*- coding: utf-8 -*-
"""Reconstruit le terrain 3D sur la zone élargie ~68×69 km (Lourmarin + sommet du Ventoux).

Sources (lecture seule) :
  - viewer\\mnt_hd\\        dalles GeoTIFF 0,5 m téléchargées pour cette zone
  - Rando\\carte\\mnt\\     dalles du projet d'origine (comblent le centre)

Sorties (écrasées) :
  - viewer\\height.bin   uint16, 10 m/px, ligne 0 = nord,
                         élévation = emin + q/65535×(emax−emin)
  - viewer\\meta.json     mêmes clés qu'avant

Sauvegardes faites une seule fois avant écrasement :
  - viewer\\height_31km.backup.bin / viewer\\meta_31km.backup.json

Usage : python viewer\\reconstruire_56km.py
"""
import json
import shutil
import sys
import time
from pathlib import Path

import numpy as np
import rasterio
from pyproj import Transformer
from scipy import ndimage

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ICI = Path(__file__).resolve().parent
HD = ICI / "mnt_hd"
ORIG = Path(r"C:\Users\sram9\Desktop\Rando\carte\mnt")
HBIN = ICI / "height.bin"
META = ICI / "meta.json"

HOTEL_E, HOTEL_N = 868990.5, 6315105.7   # hôtel La Font de Lauro (Lambert-93)
PAS_SORTIE = 10.0                          # m/px souhaité
RAYON_PX = 3500.0                            # disque 35 km (inclut Lourmarin 25 km + sommet du Ventoux 32 km + Orange 34,3 km)
LOURMARIN = (43.775582, 5.351556)             # lat, lon WGS84

# ---- 1) Sauvegardes de l'existant (une seule fois, jamais écrasées) ----
for src, bak in [(HBIN, ICI / "height_31km.backup.bin"),
                 (META, ICI / "meta_31km.backup.json")]:
    if src.exists() and not bak.exists():
        shutil.copy2(src, bak)
        print(f"Sauvegarde -> {bak.name} ({bak.stat().st_size / 1e6:.1f} Mo)")
    elif bak.exists():
        print(f"Sauvegarde déjà présente : {bak.name} (non écrasée)")

# ---- 2) Inventaire des dalles : bornes réelles, format, pas ----
dalles = []          # (left, bottom, right, top, chemin)
pas_vu = None
for dossier in (HD, ORIG):
    for f in dossier.iterdir():
        if not f.name.startswith("LHD_FXX_") or f.name.endswith(".aux.xml"):
            continue
        with rasterio.open(f) as ds:
            b = ds.bounds
            pas = abs(ds.transform.a)
            if pas_vu is None:
                pas_vu = pas
            elif abs(pas - pas_vu) > 1e-9:
                sys.exit(f"Pas incohérent : {f.name} ({pas} vs {pas_vu})")
            if ds.shape != (2000, 2000):
                sys.exit(f"Shape inattendue : {f.name} {ds.shape}")
            dalles.append((b.left, b.bottom, b.right, b.top, f))

print(f"Dalles trouvées : {len(dalles)}  (pas source {pas_vu} m)")
FACT = round(PAS_SORTIE / pas_vu)
assert abs(pas_vu * FACT - PAS_SORTIE) < 1e-6, "pas source non commensurable avec 10 m"
B = 2000 // FACT                       # côté du bloc de sortie (px 10 m) par dalle
print(f"Downsampling ×{FACT} : chaque dalle 2000×2000 -> bloc {B}×{B} (10 m/px)")

Emin = min(d[0] for d in dalles)
Emax = max(d[2] for d in dalles)
Nmin = min(d[1] for d in dalles)
Nmax = max(d[3] for d in dalles)
nx, ny = round((Emax - Emin) / PAS_SORTIE), round((Nmax - Nmin) / PAS_SORTIE)
print(f"Emprise : E [{Emin} .. {Emax}]  N [{Nmin} .. {Nmax}]  -> grille {nx}×{ny} @ 10 m")

# ---- 3) Mosaïque : moyenne par blocs 20×20, nodata géré ----
out = np.full((ny, nx), np.nan, dtype=np.float32)
t0 = time.time()
for i, (left, bottom, right, top, f) in enumerate(dalles, 1):
    with rasterio.open(f) as ds:
        d = ds.read(1).astype(np.float32)
    d[~np.isfinite(d) | (d <= -9000)] = np.nan
    b = d.reshape(B, FACT, B, FACT)
    ok = np.isfinite(b)
    s = np.where(ok, b, 0.0).sum(axis=(1, 3), dtype=np.float32)
    c = ok.sum(axis=(1, 3))
    bloc = np.where(c > 0, s / np.maximum(c, 1), np.nan).astype(np.float32)
    r0 = int(round((Nmax - top) / PAS_SORTIE))     # ligne 0 = nord
    c0 = int(round((left - Emin) / PAS_SORTIE))
    out[r0:r0 + B, c0:c0 + B] = bloc
    if i % 400 == 0:
        print(f"  {i}/{len(dalles)} dalles ({time.time() - t0:.0f}s)", flush=True)

nans = int((~np.isfinite(out)).sum())
print(f"Mosaïque : {len(dalles)} dalles en {time.time() - t0:.0f}s, "
      f"{nans} pixels vides restants")

# ---- 4) Comblage des trous par plus proche voisin (comme export_carte.py) ----
if nans:
    vide = ~np.isfinite(out)
    _, idx = ndimage.distance_transform_edt(vide, return_indices=True)
    out = out[idx[0], idx[1]]
    del vide, idx
    print(f"{nans} pixels vides comblés par plus proche voisin")

# ---- 5) Disque d'affichage centré hôtel -> échelle d'altitude emin/emax ----
cx, cy = (HOTEL_E - Emin) / PAS_SORTIE, (Nmax - HOTEL_N) / PAS_SORTIE
cols = np.arange(nx, dtype=np.float64)
dy = np.abs(np.arange(ny, dtype=np.float64)[:, None] - cy)
hw = np.sqrt(np.maximum(RAYON_PX ** 2 - dy * dy, 0.0))
masque = np.abs(cols[None, :] - cx) <= hw
emin, emax = float(out[masque].min()), float(out[masque].max())
print(f"Hôtel px ({cx:.1f}, {cy:.1f}), disque {RAYON_PX:.0f} px, "
      f"altitudes du disque {emin:.1f}–{emax:.1f} m")

# ---- 6) Encodage uint16 + écriture (tmp -> replace) ----
q = np.clip(np.round((out - emin) / (emax - emin) * 65535.0), 0, 65535)
(tmp := ICI / "height.bin.tmp").write_bytes(q.astype("<u2").tobytes())
tmp.replace(HBIN)
print(f"height.bin écrit : {HBIN.stat().st_size / 1e6:.1f} Mo")

meta = {
    "nx": nx, "ny": ny, "pas_m": PAS_SORTIE,
    "xmin": Emin, "xmax": Emax, "ymin": Nmin, "ymax": Nmax,
    "emin": emin, "emax": emax,
    "hotel_px": [cx, cy], "rayon_px": RAYON_PX,
    "source": "MNT LiDAR HD 0,5 m — IGN / Géoplateforme (data.geopf.fr)",
    "note": "Zone élargie ~68×69 km (Lourmarin + sommet du Ventoux) : pas 10.0 m "
            "(downsamplé ×20 depuis 0,5 m). Original 31×31 km : height_31km.backup.bin",
}
META.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
print("meta.json écrit")

# ---- 7) Vérifications ----
H = np.frombuffer(HBIN.read_bytes(), dtype="<u2").reshape(ny, nx)
alt_h = emin + H[int(round(cy)), int(round(cx))] / 65535.0 * (emax - emin)
print(f"Altitude au pixel hôtel : {alt_h:.1f} m")
tr = Transformer.from_crs("EPSG:4326", "EPSG:2154", always_xy=True)
E, N = tr.transform(LOURMARIN[1], LOURMARIN[0])
d_h = np.hypot(E - HOTEL_E, N - HOTEL_N)
dans_grille = Emin <= E <= Emax and Nmin <= N <= Nmax
dans_disque = d_h <= RAYON_PX * PAS_SORTIE
print(f"Lourmarin : E={E:.1f} N={N:.1f}, à {d_h / 1000:.1f} km de l'hôtel, "
      f"dans la grille={dans_grille}, dans le disque={dans_disque}")
print("Terminé." if dans_grille and dans_disque else "ATTENTION : vérifier Lourmarin !")
