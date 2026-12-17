# -*- coding: utf-8 -*-
"""
Fabrique une version allégée de height.bin en baissant la résolution
(pas de 2,5 m à 10 m => facteur 4), SANS toucher à l'original :
- l'original est copié dans height_2.5m.backup.bin (une seule fois)
- meta.json est copié dans meta_2.5m.backup.json
- height.bin est réécrit en 3100x3100 @ 10 m (~19 Mo)

Emprise, altitudes min/max, position de l'hôtel : inchangées physiquement
(seules les dimensions de la grille et le pas changent).
"""
import json
import shutil
import sys
from pathlib import Path

import numpy as np

sys.stdout.reconfigure(encoding="utf-8")

DOSSIER = Path(__file__).resolve().parent
HBIN = DOSSIER / "height.bin"
META = DOSSIER / "meta.json"
BACKUP_BIN = DOSSIER / "height_2.5m.backup.bin"
BACKUP_META = DOSSIER / "meta_2.5m.backup.json"

FACTEUR = 4  # 2,5 m -> 10 m

meta = json.loads(META.read_text(encoding="utf-8"))
nx, ny = meta["nx"], meta["ny"]
assert nx % FACTEUR == 0 and ny % FACTEUR == 0, "grille non divisible par 4"

# 1) Sauvegarde de l'original (une seule fois, jamais écrasée)
if not BACKUP_BIN.exists():
    shutil.copy2(HBIN, BACKUP_BIN)
    print(f"Sauvegarde original -> {BACKUP_BIN.name} ({BACKUP_BIN.stat().st_size / 1e6:.1f} Mo)")
else:
    print(f"Sauvegarde déjà présente : {BACKUP_BIN.name} (non écrasée)")
if not BACKUP_META.exists():
    shutil.copy2(META, BACKUP_META)
    print(f"Sauvegarde meta   -> {BACKUP_META.name}")
else:
    print(f"Sauvegarde meta déjà présente : {BACKUP_META.name}")

# 2) Downsampling par moyenne sur blocs 4x4
print(f"Lecture de {HBIN.name} ...")
brut = np.frombuffer(HBIN.read_bytes(), dtype="<u2")
assert brut.size == nx * ny, "taille height.bin incohérente avec meta.json"
H = brut.reshape(ny, nx)
nx2, ny2 = nx // FACTEUR, ny // FACTEUR
H2 = H.reshape(ny2, FACTEUR, nx2, FACTEUR).mean(axis=(1, 3)).astype("<u2")
print(f"Nouvelle grille : {nx2}x{ny2} @ {meta['pas_m'] * FACTEUR} m")

(tmp := DOSSIER / "height.bin.tmp").write_bytes(H2.tobytes())
(tmp).replace(HBIN)
print(f"height.bin écrit : {HBIN.stat().st_size / 1e6:.1f} Mo")

# 3) meta.json mis à jour (seules les dimensions changent)
meta["nx"], meta["ny"] = nx2, ny2
meta["pas_m"] = meta["pas_m"] * FACTEUR
meta["hotel_px"] = [round(v / FACTEUR, 3) for v in meta["hotel_px"]]
meta["rayon_px"] = meta["rayon_px"] / FACTEUR
meta["note"] = f"Version allégée : pas {meta['pas_m']} m (downsamplé x{FACTEUR} depuis 2,5 m). Original : height_2.5m.backup.bin"
META.write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding="utf-8")
print("meta.json mis à jour :")
print(json.dumps(meta, indent=1, ensure_ascii=False))