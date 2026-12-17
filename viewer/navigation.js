// navigation.js — Déplacement libre sur la carte au clavier (style Google Maps).
// Touches physiques WASD (AZERTY : ZQSD ; QWERTY : WASD) + flèches :
//   avancer / reculer par rapport à la direction de la vue, déplacement latéral.
// Maj = ×3 plus rapide. Vitesse proportionnelle au niveau de zoom (loin = grand pas).
// event.code = position physique de la touche → les 2 claviers marchent sans logique.

window.Nav = (function () {
  let cam = null, ctrl = null;
  const enclenchees = new Set();   // codes des touches maintenues
  let dernierTemps = 0;

  const AVANCE = new Set(["KeyW", "ArrowUp"]);
  const RECULE = new Set(["KeyS", "ArrowDown"]);
  const GAUCHE = new Set(["KeyA", "ArrowLeft"]);
  const DROITE = new Set(["KeyD", "ArrowRight"]);
  const TOUTES = new Set([...AVANCE, ...RECULE, ...GAUCHE, ...DROITE]);

  function estChamp(e) {   // ne pas voler les frappes du champ de recherche
    const t = e.target;
    return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" ||
                 t.tagName === "SELECT" || t.isContentEditable);
  }

  function surKeydown(e) {
    if (!TOUTES.has(e.code) || estChamp(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();                 // bloque le défilement de la page (flèches)
    enclenchees.add(e.code);
  }
  function surKeyup(e) { enclenchees.delete(e.code); }

  function contient(set) {
    for (const c of set) if (enclenchees.has(c)) return true;
    return false;
  }

  const RAYON_CLAMP = 34000;   // 34 km : on ne se perd pas hors du disque (~34 km, inclut Lourmarin + sommet du Ventoux)

  // Appelé à chaque image : déplace caméra + point de visée ensemble (glisse carte).
  function maj() {
    if (!cam || enclenchees.size === 0) { dernierTemps = performance.now(); return; }
    const maintenant = performance.now();
    const dt = Math.min(0.1, (maintenant - dernierTemps) * 0.001); // sec, plafonné
    dernierTemps = maintenant;

    // Direction "avant" = regard de la caméra projeté à plat (y = 0).
    const dir = new THREE.Vector3();
    cam.getWorldDirection(dir);
    dir.y = 0;
    if (dir.lengthSq() < 1e-9) dir.set(0, 0, -1);
    dir.normalize();
    const droite = new THREE.Vector3(-dir.z, 0, dir.x);   // perpendiculaire à droite

    const pas = new THREE.Vector3();
    if (contient(AVANCE)) pas.add(dir);
    if (contient(RECULE)) pas.sub(dir);
    if (contient(DROITE)) pas.add(droite);
    if (contient(GAUCHE)) pas.sub(droite);
    if (pas.lengthSq() === 0) return;
    pas.normalize();

    // Vitesse ∝ distance caméra → cible (loin = grand pas, comme Google Earth).
    const dist = cam.position.distanceTo(ctrl.target);
    let vitesse = Math.min(15000, Math.max(60, dist * 0.8));
    if (enclenchees.has("ShiftLeft") || enclenchees.has("ShiftRight")) vitesse *= 3;

    const delta = pas.multiplyScalar(vitesse * dt);
    cam.position.add(delta);
    ctrl.target.add(delta);

    // Clamp : on reste à moins de 25 km du centre (hôtel).
    const t = ctrl.target;
    const d = Math.hypot(t.x, t.z);
    if (d > RAYON_CLAMP) {
      const k = RAYON_CLAMP / d;
      const dx = t.x * k - t.x, dz = t.z * k - t.z;
      t.x *= k; t.z *= k;
      cam.position.x += dx; cam.position.z += dz;   // décalage identique = vue stable
    }
  }

  return {
    init(camera, controles) {
      cam = camera; ctrl = controles;
      dernierTemps = performance.now();
      window.addEventListener("keydown", surKeydown);
      window.addEventListener("keyup", surKeyup);
      window.addEventListener("blur", () => enclenchees.clear()); // pas de "fantôme" en changeant de fenêtre
    },
    maj,
  };
})();