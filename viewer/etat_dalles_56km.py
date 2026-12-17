# -*- coding: utf-8 -*-
"""
État des lieux rapide des dalles LiDAR HD 56 km dans viewer\mnt_hd :
compte, bornes (union), trous de couverture, taille.

Usage : python etat_dalles_56km.py
"""
import sys
from pathlib import Path

import numpy as np
import rasterio
from rasterio.warp import transform_bounds

sys.stdout.reconfigure(encoding="utf-8")

DOSSIER = Path(__file__).resolve().parent / "mnt_hd"

dalles = sorted(f for f in DOSSIER.iterdir() if f.name.startswith("LHD_FXX_"))
print(f"Dalles trouvées : {len(dalles)}")

xmin = ymin = float("inf")
xmax = ymax = float("-inf")
cells = {}  # (colonne, ligne) -> (xmin, xmax, ymin, ymax)

for f in dalles:
    with rasterio.open(f) as ds:
        b = ds.bounds
        xmin = min(xmin, b.left)
        xmax = max(xmax, b.right)
        ymin = min(ymin, b.bottom)
        ymax = max(ymax, b.top)
        # index de grille : b.left/k => k-1, b.right/k => k
        col = int(round(b.left / 1000.0))
        lig = int(round(b.top / 1000.0))
        if (col, lig) in cells:
            print(f"DOUBLON : {f.name} occupé aussi par {cells[(col, lig)]}")
        cells[(col, lig)] = (b.left, b.right, b.top, b.bottom)

print(f"Union bornes : E [{xmin:.2f} .. {xmax:.2f}]  N [{ymin:.2f} .. {ymax:.2f}]")
print(f"Emprise : {(xmax - xmin)/1000:.1f} x {(ymax - ymin)/1000:.1f} km")

# grille de couverture
cols = sorted({c for c, _ in cells})
ligs = sorted({l for _, l in cells})
print(f"Colonnes : {cols[0]}..{cols[-1]} ({len(cols)})  Lignes : {ligs[0]}..{ligs[-1]} ({len(ligs)})")

plein = len(cols) * len(ligs)
print(f"Couverture : {len(cells)} dalles sur {plein} si boîte pleine")

# trous : cases manquantes dans la boîte englobante
present = set(cells)
manquantes = []
for c in range(cols[0], cols[-1] + 1):
    for l in range(ligs[0], ligs[-1] + 1):
        if (c, l) not in present:
            manquantes.append((c, l))
print(f"Cases manquantes dans la boîte englobante : {len(manquantes)}")
if manquantes:
    # regroupement en zones
    print("Exemples (colonne,ligne) : ", manquantes[:20])

# contrôle cohérence bounds : chaque dalle fait exactement 1 km de côté
mauvaises = []
for f in dalles:
    with rasterio.open(f) as ds:
        b = ds.bounds
        if abs((b.right - b.left) - 1000.0) > 0.01 or abs((b.top - b.bottom) - 1000.0) > 0.01:
            mauvaises.append(f.name)
print(f"Dalles avec côté != 1000 m : {len(mauvaises)}")
if mauvaises:
    print(mauvaises[:10])

# alignement grille
off = set()
for f in dalles[:50]:
    with rasterio.open(f) as ds:
        off.add(round(ds.bounds.left % 1000.0, 3))
print(f"Décalage bornes gauche % 1000 (échantillon) : {sorted(off)}")