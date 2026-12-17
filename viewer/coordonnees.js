"use strict";
// coordonnees.js — Double-clic sur le terrain 3D : poser un marqueur + afficher
// ses coordonnées GPS. Clic sur un marqueur : popup avec bouton Supprimer.
// Coordonnées : point monde -> Lambert-93 (E/N) -> lat/lon WGS84, conversion
// par proj4 (vendorisé en local : proj4.min.js, validé contre pyproj à 0,0000 mm
// d'écart sur une grille de 165 points, définition EPSG:2154 lat_1=44 lat_2=49).
// Hauteur du sol : T3D.yMonde(x,z) — aucune formule dupliquée ici.

window.Coordonnees = (() => {
  let cam, scene, rend;
  const marqueurs = [];            // { x, z, lat, lon, alt, grp, lbl }
  let popupIndex = -1;
  let minuteurToast = 0;

  proj4.defs("EPSG:2154",
    "+proj=lcc +lat_1=44 +lat_2=49 +lat_0=46.5 +lon_0=3 +x_0=700000 +y_0=6600000 +ellps=GRS80 +units=m +no_defs");

  // ---- Interface (toast + popup, créés une fois) ----
  const toast = document.createElement("div");
  toast.id = "toast";
  document.body.appendChild(toast);

  const popup = document.createElement("div");
  popup.id = "popup-marqueur";
  popup.innerHTML = '<div id="popup-texte"></div>' +
    '<button class="obtn" id="popup-suppr">🗑 Supprimer</button>' +
    '<button class="obtn" id="popup-fermer">✕ Fermer</button>';
  document.body.appendChild(popup);
  const textePopup = popup.querySelector("#popup-texte");

  function message(txt) {
    toast.textContent = txt;
    toast.style.display = "block";
    clearTimeout(minuteurToast);
    minuteurToast = setTimeout(() => (toast.style.display = "none"), 2600);
  }

  function fmtDeg(v, pos, neg) {
    return Math.abs(v).toFixed(5) + "° " + (v >= 0 ? pos : neg);
  }
  function fmtLatLon(lat, lon) {
    return fmtDeg(lat, "N", "S") + " · " + fmtDeg(lon, "E", "W");
  }

  // ---- Marqueur 3D (épingle bleue : cône + tête) + étiquette HTML ----
  const BLEU = 0x4da6ff;
  function creerMarqueur(x, y, z, lat, lon, alt) {
    const grp = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(10, 45, 12),
      new THREE.MeshBasicMaterial({ color: BLEU }));
    cone.rotation.x = Math.PI;      // pointe vers le bas
    cone.position.y = 24;           // pointe à ~1,5 m au-dessus du sol
    grp.add(cone);
    const tete = new THREE.Mesh(new THREE.SphereGeometry(11, 14, 10),
      new THREE.MeshBasicMaterial({ color: BLEU }));
    tete.position.y = 55;
    grp.add(tete);
    grp.position.set(x, y, z);
    scene.add(grp);
    const lbl = document.createElement("div");
    lbl.className = "lbl lbl-coord";
    lbl.textContent = fmtLatLon(lat, lon) + " · " + Math.round(alt) + " m";
    document.body.appendChild(lbl);
    marqueurs.push({ x, z, lat, lon, alt, grp, lbl });
  }

  function supprimer(i) {
    const m = marqueurs.splice(i, 1)[0];
    scene.remove(m.grp);
    m.grp.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    m.lbl.remove();
  }

  // ---- Rayon caméra -> souris : point d'intersection avec le sol ----
  // Marching analytique le long du rayon (pas fin près, grossier loin), puis
  // bissection. Gère le cas caméra sous le sol (on cherche la sortie).
  function pointSol(O, D) {
    const TMAX = 120000;                       // 120 km : au-delà, c'est le ciel
    let sous = O.y <= T3D.yMonde(O.x, O.z);
    let tAvant = 0;
    for (let t = 0; ; ) {
      const y = O.y + D.y * t;
      const ys = T3D.yMonde(O.x + D.x * t, O.z + D.z * t);
      if (!sous) {
        if (y <= ys) return affiner(O, D, tAvant, t);
      } else if (y > ys) { sous = false; tAvant = t; }
      if (t >= TMAX) return null;
      t += t < 30000 ? 4 : 40;
    }
  }

  function affiner(O, D, ta, tb) {              // ta au-dessus du sol, tb dessous
    for (let i = 0; i < 30; i++) {
      const tm = (ta + tb) / 2;
      if (O.y + D.y * tm <= T3D.yMonde(O.x + D.x * tm, O.z + D.z * tm)) tb = tm;
      else ta = tm;
    }
    const t = (ta + tb) / 2;
    return new THREE.Vector3(O.x + D.x * t, O.y + D.y * t, O.z + D.z * t);
  }

  // ---- Double-clic : poser un marqueur ----
  function surDoubleClic(e) {
    e.preventDefault();
    if (marqueurSous(e) >= 0) return;           // clic sur un marqueur existant : son popup gère
    const r = rend.domElement.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = -((e.clientY - r.top) / r.height) * 2 + 1;
    const D = new THREE.Vector3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize();
    const p = pointSol(cam.position, D);
    if (!p) { message("Aucun relief sous ce point (ciel)."); return; }
    if (Math.hypot(p.x, p.z) > T3D.Rdisc) {
      message("Hors de la zone couverte par le relief.");
      return;
    }
    const E = p.x + T3D.E0, N = T3D.N0 - p.z;
    const [lon, lat] = proj4("EPSG:2154", "EPSG:4326", [E, N]);
    creerMarqueur(p.x, T3D.yMonde(p.x, p.z), p.z, lat, lon, T3D.hauteure(E, N));
  }

  // ---- Clic : sélectionner un marqueur (popup Supprimer) ----
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function marqueurSous(e) {
    if (!marqueurs.length) return -1;
    const r = rend.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1,
            -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, cam);
    const hits = raycaster.intersectObjects(marqueurs.map((m) => m.grp), true);
    if (hits.length)
      for (let i = 0; i < marqueurs.length; i++)
        if (marqueurs[i].grp === hits[0].object.parent) return i;
    // Repli quand on est dézoomé (épingles de quelques pixels) : proximité écran
    let meilleur = -1, meilleure = 20;
    for (let i = 0; i < marqueurs.length; i++) {
      const m = marqueurs[i];
      const v = new THREE.Vector3(m.x, m.grp.position.y + 55, m.z).project(cam);
      if (v.z > 1) continue;
      const d = Math.hypot((v.x + 1) / 2 * innerWidth - e.clientX,
                           (1 - v.y) / 2 * innerHeight - e.clientY);
      if (d < meilleure) { meilleure = d; meilleur = i; }
    }
    return meilleur;
  }

  let downX = 0, downY = 0;
  function surPointerDown(e) { downX = e.clientX; downY = e.clientY; }
  function surClic(e) {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;  // glisser = orbite, pas un clic
    const i = marqueurSous(e);
    if (i >= 0) ouvrirPopup(i); else fermerPopup();
  }

  // ---- Popup de suppression ----
  function ouvrirPopup(i) {
    popupIndex = i;
    const m = marqueurs[i];
    textePopup.textContent = "Marqueur : " + fmtLatLon(m.lat, m.lon) +
      " · " + Math.round(m.alt) + " m d'altitude";
    popup.style.display = "flex";
    placerPopup();
  }
  function fermerPopup() { popupIndex = -1; popup.style.display = "none"; }
  function placerPopup() {
    if (popupIndex < 0) return;
    const m = marqueurs[popupIndex];
    const v = new THREE.Vector3(m.x, m.grp.position.y + 60, m.z).project(cam);
    const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
    const pw = popup.offsetWidth, ph = popup.offsetHeight;
    popup.style.left = Math.min(Math.max(8, sx - pw / 2), innerWidth - pw - 8) + "px";
    popup.style.top = Math.min(Math.max(8, sy - ph - 16), innerHeight - ph - 8) + "px";
  }
  popup.querySelector("#popup-suppr").onclick = () => {
    if (popupIndex >= 0) { supprimer(popupIndex); fermerPopup(); }
  };
  popup.querySelector("#popup-fermer").onclick = fermerPopup;

  // ---- Appelé à chaque image : hauteurs (exagération) + positions écran ----
  function maj() {
    for (const m of marqueurs) {
      m.grp.position.y = T3D.yMonde(m.x, m.z);
      const v = new THREE.Vector3(m.x, m.grp.position.y + 72, m.z).project(cam);
      if (v.z > 1) { m.lbl.style.display = "none"; continue; }
      m.lbl.style.display = "";
      m.lbl.style.left = ((v.x + 1) / 2 * innerWidth) + "px";
      m.lbl.style.top = ((1 - v.y) / 2 * innerHeight) + "px";
    }
    placerPopup();
  }

  function init(camera, sc, renderer) {
    cam = camera; scene = sc; rend = renderer;
    rend.domElement.addEventListener("dblclick", surDoubleClic);
    rend.domElement.addEventListener("pointerdown", surPointerDown);
    rend.domElement.addEventListener("click", surClic);
  }

  return { init, maj };
})();