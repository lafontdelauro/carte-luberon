# -*- coding: utf-8 -*-
"""Test mobile (tactile) de la carte 3D : https://lafontdelauro.github.io/carte-luberon/

Vérifie :
  1. 0 erreur console sur mobile
  2. sidebar fermée au démarrage (écran étroit)
  3. tap sur ☰ → menu ouvert
  4. tap sur la carte (canvas) → menu fermé
  5. glisser 1 doigt → la cible caméra SE DÉPLACE (pan, pas rotation :
     l'offset caméra→cible garde sa direction et sa longueur)
  6. régression desktop : un clic ne ferme PAS le menu (> 768 px)

Serveur local démarré par le script sur le port 8791 (aucun serveur requis).
"""
import sys
import threading
import math
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial

from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
RACINE = Path(r"C:\Users\sram9\Desktop\Rando-app")
PORT = 8791
CAPTURES = Path(r"C:\Users\sram9\AppData\Local\Temp\opencode")

resultats = []


def verifier(nom, cond, detail=""):
    resultats.append((nom, bool(cond)))
    print(("  OK  " if cond else "  ÉCHEC ") + nom + ((" — " + detail) if detail else ""))


class Silencieux(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def point_canvas(pg, candidats):
    """Renvoie le 1er point (x, y) dont l'élément sous le doigt est le canvas."""
    for x, y in candidats:
        tag = pg.evaluate(
            "([x, y]) => { const el = document.elementFromPoint(x, y); return el ? el.tagName : 'NULL'; }",
            [x, y],
        )
        if tag == "CANVAS":
            return (x, y)
    return None


def etat_camera(pg):
    return pg.evaluate(
        """() => {
            const c = window.__carte3d.ctrl.target, p = window.__carte3d.cam.position;
            return { tx: c.x, ty: c.y, tz: c.z, px: p.x, py: p.y, pz: p.z };
        }"""
    )


with sync_playwright() as p:
    # ---- Serveur local ----
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), partial(Silencieux, directory=str(RACINE)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    b = p.chromium.launch(args=["--enable-unsafe-swiftshader"])

    # =================Mobile (390×844, tactile)=================
    print("=== Mobile 390×844 (tactile) ===")
    ctx = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True)
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f"http://localhost:{PORT}/", wait_until="load", timeout=120000)
    pg.wait_for_function(
        "() => document.getElementById('chargement').style.display === 'none'",
        timeout=300000,
    )
    pg.wait_for_timeout(3000)

    fermee = pg.evaluate("() => document.getElementById('sidebar').classList.contains('sidebar-closed')")
    verifier("mobile : sidebar fermée au démarrage", fermee)

    pg.tap("#sidebar-open-btn")
    pg.wait_for_timeout(400)
    ouverte = pg.evaluate("() => !document.getElementById('sidebar').classList.contains('sidebar-closed')")
    verifier("tap sur ☰ → menu ouvert", ouverte)

    pt = point_canvas(pg, [(340, 300), (200, 500), (300, 650), (100, 750)])
    verifier("un point du canvas est trouvé", pt is not None, str(pt))
    if pt:
        pg.touchscreen.tap(pt[0], pt[1])
        pg.wait_for_timeout(400)
        refermee = pg.evaluate("() => document.getElementById('sidebar').classList.contains('sidebar-closed')")
        verifier("tap sur la carte → menu fermé", refermee)

    # ---- Glisser 1 doigt : la cible caméra doit se déplacer (pan) ----
    avant = etat_camera(pg)
    cdp = ctx.new_cdp_session(pg)
    x0, y0 = 195, 500
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y0, "id": 1}]})
    for i in range(1, 9):
        cdp.send("Input.dispatchTouchEvent", {
            "type": "touchMove",
            "touchPoints": [{"x": x0 + i * 25, "y": y0, "id": 1}],
        })
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    pg.wait_for_timeout(2000)  # laisser la damping se stabiliser
    apres = etat_camera(pg)

    moved = math.hypot(apres["tx"] - avant["tx"], apres["tz"] - avant["tz"])
    verifier("glisser 1 doigt → cible caméra déplacée (pan)", moved > 50, f"déplacement {moved:.0f} unités monde")

    off_avant = math.hypot(avant["px"] - avant["tx"], avant["pz"] - avant["tz"])
    off_apres = math.hypot(apres["px"] - apres["tx"], apres["pz"] - apres["tz"])
    verifier("offset caméra→cible conservé (translation, pas rotation)",
            abs(off_apres - off_avant) < max(1.0, off_avant * 0.01),
            f"{off_avant:.0f} → {off_apres:.0f}")

    verifier("mobile : 0 erreur console", len(errs) == 0, "; ".join(errs[:3]))
    pg.screenshot(path=str(CAPTURES / "test_mobile_carte.png"))
    ctx.close()

    # =================Desktop régression (1280×800, souris)=================
    print("=== Desktop 1280×800 (régression) ===")
    ctx2 = b.new_context(viewport={"width": 1280, "height": 800})
    pg2 = ctx2.new_page()
    errs2 = []
    pg2.on("console", lambda m: errs2.append(m.text) if m.type == "error" else None)
    pg2.on("pageerror", lambda e: errs2.append(str(e)))
    pg2.goto(f"http://localhost:{PORT}/", wait_until="load", timeout=120000)
    pg2.wait_for_function(
        "() => document.getElementById('chargement').style.display === 'none'",
        timeout=300000,
    )
    pg2.wait_for_timeout(2000)

    ouverte2 = pg2.evaluate("() => !document.getElementById('sidebar').classList.contains('sidebar-closed')")
    verifier("desktop : sidebar ouverte au démarrage", ouverte2)

    ptd = point_canvas(pg2, [(640, 400), (900, 300), (400, 600)])
    if ptd:
        pg2.mouse.click(ptd[0], ptd[1])
        pg2.wait_for_timeout(400)
        toujours = pg2.evaluate("() => !document.getElementById('sidebar').classList.contains('sidebar-closed')")
        verifier("desktop : clic sur la carte ne ferme PAS le menu", toujours)

    verifier("desktop : 0 erreur console", len(errs2) == 0, "; ".join(errs2[:3]))
    ctx2.close()
    b.close()

srv.shutdown()

n_ok = sum(1 for _, ok in resultats if ok)
print(f"\nRésultat : {n_ok}/{len(resultats)} vérifications OK")
sys.exit(0 if n_ok == len(resultats) else 1)