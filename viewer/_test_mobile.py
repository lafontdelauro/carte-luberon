# -*- coding: utf-8 -*-
"""Test mobile (tactile) de la carte 3D : navigation par flèches à l'écran.

Vérifie :
  1. 0 erreur console sur mobile
  2. sidebar fermée au démarrage (écran étroit)
  3. tap sur ☰ → menu ouvert ; tap sur la carte → menu fermé
  4. glisser 1 doigt → TOURNE la vue (retour méthode classique) : la cible
     caméra reste stable, la position caméra bouge, distance conservée
  5. maintien de la flèche ↑ → la caméra SE DÉPLACE (pan comme au clavier)
  6. brouillard adapté au zoom : à HUD ~10 000 m le relief reste visible
     (fog near suit la distance caméra→cible, au lieu de 9 000 fixes)
  7. régression desktop : clic ne ferme pas le menu ; flèche clavier déplace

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


def maintenir(pg, cdp, x, y, ms):
    """Mit le doigt sur un point pendant ms millisecondes (pointerdown → pause → pointerup)."""
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y, "id": 1}]})
    pg.wait_for_timeout(ms)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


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

    pt = point_canvas(pg, [(340, 300), (200, 500), (100, 650)])
    verifier("un point du canvas est trouvé", pt is not None, str(pt))
    if pt:
        pg.touchscreen.tap(pt[0], pt[1])
        pg.wait_for_timeout(400)
        refermee = pg.evaluate("() => document.getElementById('sidebar').classList.contains('sidebar-closed')")
        verifier("tap sur la carte → menu fermé", refermee)

    # ---- Glisser 1 doigt : méthode classique = TOURNER (cible stable) ----
    avant = etat_camera(pg)
    cdp = ctx.new_cdp_session(pg)
    x0, y0 = 195, 400
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y0, "id": 1}]})
    for i in range(1, 9):
        cdp.send("Input.dispatchTouchEvent", {
            "type": "touchMove",
            "touchPoints": [{"x": x0 + i * 25, "y": y0, "id": 1}],
        })
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    pg.wait_for_timeout(2000)  # laisser la damping se stabiliser
    apres = etat_camera(pg)

    moved_cible = math.hypot(apres["tx"] - avant["tx"], apres["tz"] - avant["tz"])
    moved_cam = math.hypot(apres["px"] - avant["px"], apres["pz"] - avant["pz"])
    verifier("glisser 1 doigt → cible stable (tourne, ne se déplace pas)", moved_cible < 30,
            f"cible a bougé de {moved_cible:.0f} unités")
    verifier("glisser 1 doigt → position caméra a changé (rotation)", moved_cam > 50,
            f"caméra a bougé de {moved_cam:.0f} unités")

    off_avant = math.hypot(avant["px"] - avant["tx"], avant["pz"] - avant["tz"])
    off_apres = math.hypot(apres["px"] - apres["tx"], apres["pz"] - apres["tz"])
    verifier("distance caméra→cible conservée (rotation orthogonale)",
            abs(off_apres - off_avant) < max(1.0, off_avant * 0.01),
            f"{off_avant:.0f} → {off_apres:.0f}")

    # ---- Maintien flèche ↑ : la caméra doit se déplacer (comme le clavier) ----
    btn = pg.locator(".fleche-haut")
    verifier("la flèche ↑ est visible", btn.is_visible())
    box = btn.bounding_box()
    verifier("la flèche ↑ est cliquable (boîte définie)", box is not None)
    if box:
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        avant2 = etat_camera(pg)
        maintenir(pg, cdp, cx, cy, 900)
        pg.wait_for_timeout(300)
        apres2 = etat_camera(pg)
        moved = math.hypot(apres2["tx"] - avant2["tx"], apres2["tz"] - avant2["tz"])
        verifier("maintien flèche ↑ → cible caméra déplacée (pan)", moved > 50,
                f"déplacement {moved:.0f} unités monde")
        moved_cam2 = math.hypot(apres2["px"] - avant2["px"], apres2["pz"] - avant2["pz"])
        verifier("maintien flèche ↑ → caméra déplacée avec la cible", moved_cam2 > 50,
                f"déplacement {moved_cam2:.0f} unités monde")

    # Relâchement : plus de mouvement fantôme une fois le doigt levé
    apres3 = etat_camera(pg)
    pg.wait_for_timeout(800)
    apres4 = etat_camera(pg)
    derive = math.hypot(apres4["tx"] - apres3["tx"], apres4["tz"] - apres3["tz"])
    verifier("relâchement → plus de mouvement (pas de clé fantôme)", derive < 5,
            f"dérive {derive:.0f} unités")

    # ---- Brouillard adapté au zoom : relief visible à HUD ~10 000 m ----
    # Scénario de Jo : dézoom mobile → tout le sol noyé dans le bleu du fog
    # (fixe 9 000→45 000 avant correctif). On met la caméra comme un
    # pincement-out : y = 30 000 monde ≈ 10 075 m affichés par le HUD.
    pg.evaluate("""() => {
        const { cam, ctrl } = window.__carte3d;
        const t = ctrl.target;
        cam.position.set(t.x, 30000, t.z + 30000); // vue inclinée à 45°
        cam.lookAt(t);
        ctrl.update();
    }""")
    pg.wait_for_timeout(1200)
    fog = pg.evaluate("""() => {
        const { cam, ctrl, scene } = window.__carte3d;
        return { near: scene.fog.near, far: scene.fog.far,
                 dist: cam.position.distanceTo(ctrl.target) };
    }""")
    near_attendu = max(9000, fog["dist"] * 1.2)
    verifier("fog s'adapte au zoom : near ≈ 1,2 × distance caméra→cible",
            abs(fog["near"] - near_attendu) < 1,
            f"near={fog['near']:.0f}, dist={fog['dist']:.0f}")
    verifier("fog garde 36 000 unités d'épaisseur (brume horizonte)",
            abs(fog["far"] - fog["near"] - 36000) < 1,
            f"far-near={fog['far'] - fog['near']:.0f}")

    # Contrôle pixels : le centre de l'écran ne doit plus être que du bleu ciel.
    # Avant correctif, le sol sous la caméra était à ~93 % de brouillard.
    png = pg.screenshot(clip={"x": 95, "y": 300, "width": 200, "height": 260})
    avec = CAPTURES / "test_mobile_fog.png"
    avec.write_bytes(png)
    from PIL import Image
    im = Image.open(avec).convert("RGB")
    px = list(im.getdata())
    n_bleu = sum(1 for r, v, b in px
                 if abs(r - 157) <= 16 and abs(v - 184) <= 16 and abs(b - 216) <= 16)
    part_bleue = n_bleu / len(px)
    verifier("dézoom HUD ~10 000 m : relief visible (centre < 40 % bleu)",
            part_bleue < 0.40, f"{part_bleue * 100:.0f} % de pixels bleu ciel")

    # Zoom serré : le near reste au minimum historique 9 000 (inchangé)
    pg.evaluate("""() => {
        const { cam, ctrl } = window.__carte3d;
        const t = ctrl.target;
        cam.position.set(t.x, t.y + 2000, t.z + 2000);
        cam.lookAt(t);
        ctrl.update();
    }""")
    pg.wait_for_timeout(800)
    fog_pres = pg.evaluate("() => window.__carte3d.scene.fog.near")
    verifier("zoom serré : fog near reste à 9 000 (comportement historique)",
            abs(fog_pres - 9000) < 1, f"near={fog_pres:.0f}")

    verifier("mobile : 0 erreur console", len(errs) == 0, "; ".join(errs[:3]))
    pg.screenshot(path=str(CAPTURES / "test_mobile_fleches.png"))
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

    # Flèches du clavier : toujours actives (navigation.js inchangé)
    avantk = etat_camera(pg2)
    pg2.keyboard.down("ArrowDown")
    pg2.wait_for_timeout(600)
    pg2.keyboard.up("ArrowDown")
    pg2.wait_for_timeout(200)
    apresk = etat_camera(pg2)
    movedk = math.hypot(apresk["tx"] - avantk["tx"], apresk["tz"] - avantk["tz"])
    verifier("desktop : flèche clavier déplace la caméra", movedk > 50,
            f"déplacement {movedk:.0f} unités monde")

    # Clic souris maintenu sur une flèche écran : également actif
    btn2 = pg2.locator(".fleche-bas")
    box2 = btn2.bounding_box()
    if box2:
        avantm = etat_camera(pg2)
        pg2.mouse.move(box2["x"] + box2["width"] / 2, box2["y"] + box2["height"] / 2)
        pg2.mouse.down()
        pg2.wait_for_timeout(600)
        pg2.mouse.up()
        pg2.wait_for_timeout(200)
        apresm = etat_camera(pg2)
        movedm = math.hypot(apresm["tx"] - avantm["tx"], apresm["tz"] - avantm["tz"])
        verifier("desktop : maintien souris sur flèche ↓ déplace la caméra", movedm > 50,
                f"déplacement {movedm:.0f} unités monde")

    verifier("desktop : 0 erreur console", len(errs2) == 0, "; ".join(errs2[:3]))
    ctx2.close()
    b.close()

srv.shutdown()

n_ok = sum(1 for _, ok in resultats if ok)
print(f"\nRésultat : {n_ok}/{len(resultats)} vérifications OK")
sys.exit(0 if n_ok == len(resultats) else 1)