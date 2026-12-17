# -*- coding: utf-8 -*-
"""Télécharge les dalles MNT LiDAR HD manquantes pour la zone 56x56 km (option B).

- La liste des dalles manquantes (nom -> URL WMS) est produite par le sonde WFS
  (Jeton de travail : dalles_manquantes_urls.json à côté de ce script).
- Destination : Rando-app\\mnt_hd\\ (dossier dédié, NE PAS publier sur GitHub).
- Reprenable : les dalles déjà téléchargées sont ignorées.
- Écriture atomique (.part puis replace) + vérification en-tête GeoTIFF.

Usage : python telecharger_dalles_56km.py [--teste N]
"""
import argparse
import concurrent.futures
import json
import sys
import threading
import time
import urllib.request
from pathlib import Path
from urllib.error import URLError, HTTPError

sys.stdout.reconfigure(encoding="utf-8")

ICI = Path(__file__).resolve().parent
LISTE = ICI / "dalles_manquantes_urls.json"
DOSSIER = ICI / "mnt_hd"
UA = {"User-Agent": "rando-jo-tool/1.0 (données IGN Licence Ouverte 2.0)"}


def telecharger(nom, url, force=False):
    chemin = DOSSIER / nom
    if chemin.exists() and chemin.stat().st_size > 14_000_000 and not force:
        return "déjà là"
    tmp = chemin.with_suffix(".part")
    for essai in range(1, 4):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=300) as r:
                blob = r.read()
            if len(blob) < 14_000_000 or blob[:4] not in (b"II*\x00", b"MM\x00*"):
                raise ValueError(f"fichier suspect ({len(blob)} o)")
            tmp.write_bytes(blob)
            tmp.replace(chemin)
            return "ok"
        except Exception as e:
            if essai == 3:
                return f"ÉCHEC : {e}"
            time.sleep(1.5 * essai)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--teste", type=int, default=0, help="ne télécharge que N dalles (test)")
    ap.add_argument("--threads", type=int, default=8)
    ap.add_argument("--liste", type=Path, default=LISTE,
                    help="fichier json nom -> URL (défaut : dalles_manquantes_urls.json)")
    args = ap.parse_args()

    mapping = json.loads(args.liste.read_text(encoding="utf-8"))
    DOSSIER.mkdir(exist_ok=True)
    noms = sorted(mapping)[: args.teste] if args.teste else sorted(mapping)

    fait, echecs = 0, []
    lock = threading.Lock()
    t0 = time.time()
    octets = 0

    def worker(nom):
        nonlocal fait, octets
        r = telecharger(nom, mapping[nom])
        with lock:
            fait += 1
            if r != "ok":
                echecs.append((nom, r))
            else:
                octets += 1
            if fait % 25 == 0 or fait == len(noms):
                v = fait / max(time.time() - t0, 1)
                go = fait * 14.5 / 1024
                print(f"  {fait}/{len(noms)} dalles  ({v:.2f} d/s)  ~{go:.1f} Go", flush=True)

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.threads) as ex:
        list(ex.map(worker, noms))

    dt = time.time() - t0
    print(f"Terminé en {dt / 60:.1f} min. Échecs : {len(echecs)}")
    for nom, err in echecs[:20]:
        print("  ", nom, err)
    if echecs and len(echecs) < len(noms):
        restants = {n: mapping[n] for n, _ in echecs}
        (ICI / "dalles_echecs.json").write_text(json.dumps(restants, ensure_ascii=False), encoding="utf-8")
        print("Échecs enregistrées dans dalles_echecs.json (relancer le script).")


if __name__ == "__main__":
    main()