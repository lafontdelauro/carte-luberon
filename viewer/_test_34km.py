# -*- coding: utf-8 -*-
"""Test automatisé après reconstruction 35 km : carte-3d (8767) + rando (8766).

Vérifie : 0 erreur console/page, relief chargé, Lourmarin + lieux lointains
devenus visibles en 3D, marqueurs/étiquettes présents, sentiers chargés.
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
CAPTURES = Path(r"C:\Users\sram9\AppData\Local\Temp\opencode")

resultats = []


def verifier(nom, cond, detail=""):
    resultats.append((nom, bool(cond), detail))
    print(("  OK  " if cond else "  ÉCHEC ") + nom + ((" — " + detail) if detail else ""))


with sync_playwright() as p:
    b = p.chromium.launch(args=["--enable-unsafe-swiftshader"])

    # ---------- Page 1 : carte-3d (port 8767) ----------
    print("=== carte-3d (http://localhost:8767/carte-3d/) ===")
    pg = b.new_page(viewport={"width": 1600, "height": 900})
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8767/carte-3d/", wait_until="load", timeout=120000)
    pg.wait_for_function(
        "() => document.getElementById('chargement').style.display === 'none'",
        timeout=300000,
    )
    pg.wait_for_timeout(4000)  # laisser les étiquettes se projeter

    meta_js = pg.evaluate("async () => { const m = await (await fetch('/viewer/meta.json', {cache:'no-store'})).json(); return {nx: m.nx, ny: m.ny, rayon: m.rayon_px, Rdisc: T3D.Rdisc}; }")
    verifier("meta chargée : 6900×6900, Rdisc 35000",
             meta_js["nx"] == 6900 and meta_js["ny"] == 6900 and abs(meta_js["Rdisc"] - 35000) < 1,
             str(meta_js))
    verifier("0 erreur console/page (carte-3d)", len(errs) == 0, "; ".join(errs[:3]))

    lbls = pg.eval_on_selector_all(".lbl3d", "els => els.map(e => e.textContent.trim())")
    verifier("étiquettes 3D présentes", len(lbls) >= 10, f"{len(lbls)} étiquettes")
    verifier("Lourmarin a une étiquette 3D", any("Lourmarin" in t for t in lbls),
             "absente" if not any("Lourmarin" in t for t in lbls) else "")
    # Villages « marché uniquement » : marqueur visible seulement le jour de leur marché
    JOURS = {"Carpentras": "friday", "Apt": "tuesday", "Sault": "wednesday", "Bédoin": "monday"}
    for lieu, jour in JOURS.items():
        pg.select_option("#marketSelect", jour)
        pg.wait_for_timeout(600)
        lbls2 = pg.eval_on_selector_all(".lbl3d", "els => els.map(e => e.textContent.trim())")
        verifier(f"marché '{lieu}' ({jour}) apparaît en 3D", any(lieu in t for t in lbls2))
    badges = pg.eval_on_selector_all(".off-zone-badge", "els => els.length")
    verifier("0 badge « hors zone 3D » (tout est dans le disque 35 km)", badges == 0, f"{badges} badge(s)")
    pg.screenshot(path=str(CAPTURES / "test_carte3d_34km.png"))

    # ---------- Page 2 : rando (port 8766) ----------
    print("=== rando (http://localhost:8766/viewer/rando.html) ===")
    pg2 = b.new_page(viewport={"width": 1600, "height": 900})
    errs2 = []
    pg2.on("console", lambda m: errs2.append(m.text) if m.type == "error" else None)
    pg2.on("pageerror", lambda e: errs2.append(str(e)))
    pg2.goto("http://localhost:8766/viewer/rando.html", wait_until="load", timeout=120000)
    # Fin de chargement : #etat ne contient plus « Relief… » ni « Préparation », et la liste est remplie
    pg2.wait_for_function(
        "() => { const e = document.getElementById('etat'); const c = document.getElementById('compte');"
        " return e && !/Relief|Préparation|Erreur/.test(e.textContent) && c && c.textContent.trim() !== ''; }",
        timeout=300000,
    )
    pg2.wait_for_timeout(3000)

    etat = pg2.text_content("#etat") or ""
    compte = pg2.text_content("#compte") or ""
    verifier("0 erreur console/page (rando)", len(errs2) == 0, "; ".join(errs2[:3]))
    verifier("sentiers chargés (compte non vide)", compte.strip() != "", compte.strip()[:80])
    n_tubes = pg2.evaluate("() => window.T3D && document.querySelector('#vue canvas') !== null")
    verifier("scène 3D présente (canvas)", n_tubes)
    pg2.screenshot(path=str(CAPTURES / "test_rando_34km.png"))

    b.close()

n_ok = sum(1 for _, ok, _ in resultats if ok)
print(f"\nRésultat : {n_ok}/{len(resultats)} vérifications OK")
sys.exit(0 if n_ok == len(resultats) else 1)