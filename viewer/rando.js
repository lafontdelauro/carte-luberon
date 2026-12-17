"use strict";
// Rando — fichier principal : scène 3D, chargement des données, interface.
// Dépend de : terrain3d.js (T3D), liste.js (ListeSentiers), profil.js (Profil),
// sentiers.js, navigation.js (Nav), coordonnees.js (Coordonnees), proj4.min.js.

const S = window.SENTIERS.sentiers;
const $ = (id) => document.getElementById(id);
const COUL = { "pédestre": [0.27, 0.82, 0.42], "VTT": [1.0, 0.72, 0.25], "mixte": [0.35, 0.78, 1.0] };

let T3D, scene, cam, rend, ctrl;
let selTube = null, actif = -1, vol = null, attenteExag = false;
let toutObj = null, filtreType = "tous";
let anneau = null;   // anneau du marqueur hôtel

function setP(p, t) {
  document.querySelector("#barre div").style.width = p + "%";
  if (t) $("etat").textContent = t;
}

// ---- Chargement du height.bin avec barre de progression (fichier ~300 Mo) ----
async function chargeHaut() {
  const r = await fetch("height.bin", { cache: "no-store" });
  const total = +(r.headers.get("Content-Length") || 0);
  const reader = r.body.getReader();
  const morceaux = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    morceaux.push(value); got += value.length;
    setP(5 + 80 * got / Math.max(1, total), `Relief… ${Math.round(got / 1048576)} Mo`);
  }
  const buf = new Uint8Array(got);
  let o = 0;
  for (const m of morceaux) { buf.set(m, o); o += m.length; }
  return new Uint16Array(buf.buffer);
}

(async function () {
  try {
    setP(2, "Métadonnées…");
    const meta = await (await fetch("meta.json", { cache: "no-store" })).json();
    const H = await chargeHaut();
    setP(92, "Scène 3D…");
    demarrer(meta, H);
  } catch (e) {
    $("etat").textContent = "Erreur : " + e.message +
      " — relancez avec lancer_rando.bat (ouvrir le fichier en double-clic ne fonctionne pas).";
  }
})();

function demarrer(meta, H) {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9db8d8);
  scene.fog = new THREE.Fog(0x9db8d8, 9000, 45000);
  cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.5, 90000);
  rend = new THREE.WebGLRenderer({ antialias: true });
  rend.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  rend.setSize(innerWidth, innerHeight);
  $("vue").appendChild(rend.domElement);

  scene.add(new THREE.HemisphereLight(0xd8e8ff, 0x3f3a28, 0.9));
  const sun = new THREE.DirectionalLight(0xfff2dd, 1.05);
  sun.position.set(-10000, 14000, -8000);
  scene.add(sun);

  ctrl = new THREE.OrbitControls(cam, rend.domElement);
  ctrl.enableDamping = true;
  ctrl.dampingFactor = 0.08;
  ctrl.maxPolarAngle = Math.PI * 0.495;
  ctrl.minDistance = 20;
  ctrl.maxDistance = 70000;
  Nav.init(cam, ctrl);   // déplacement libre au clavier (ZQSD/WASD/flèches)

  T3D = window.T3D;
  T3D.init(meta, H, scene);
  Coordonnees.init(cam, scene, rend);   // double-clic : marqueur + coordonnées GPS
  cam.position.set(0, 11000, 21000);
  ctrl.target.set(0, 0, 0);

  // ---- Marqueur hôtel : épinglon 3D (cône + tête) + anneau pulsant + faisceau ----
  // Ancré à l'origine monde (0,0,0) = altitude exacte de l'hôtel, y=0 reste
  // stable quel que soit le curseur d'exagération.
  const ROUGE = 0xff5050;
  const epingle = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(15, 60, 16),
    new THREE.MeshBasicMaterial({ color: ROUGE }));
  cone.rotation.x = Math.PI;      // pointe vers le bas
  cone.position.y = 32;           // pointe à ~2 m au-dessus du sol
  epingle.add(cone);
  const tete = new THREE.Mesh(new THREE.SphereGeometry(16, 16, 12),
    new THREE.MeshBasicMaterial({ color: ROUGE }));
  tete.position.y = 70;
  epingle.add(tete);
  const faisceau = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 500, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xff8080, transparent: true,
      opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  faisceau.position.y = 250;
  epingle.add(faisceau);
  anneau = new THREE.Mesh(new THREE.TorusGeometry(30, 3, 8, 40),
    new THREE.MeshBasicMaterial({ color: ROUGE, transparent: true,
      opacity: 0.8, depthWrite: false }));
  anneau.rotation.x = -Math.PI / 2;
  anneau.position.y = 2;
  epingle.add(anneau);
  scene.add(epingle);

  const lbl = document.createElement("div");
  lbl.className = "lbl";
  lbl.textContent = "🏨 Hôtel La Font de Lauro";
  document.body.appendChild(lbl);

  // ---- Interface ----
  ListeSentiers.construire($("liste"), selectionner);
  filtre();
  $("recherche").oninput = filtre;
  document.querySelectorAll("#filtres .fbtn").forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll("#filtres .fbtn").forEach((x) => x.classList.remove("actif"));
      b.classList.add("actif");
      filtreType = b.dataset.f;
      filtre();
    };
  });
  // Boutons de tri par groupe (Monts de Vaucluse / Luberon) : toggle indépendant.
  document.querySelectorAll("#groupes .fbtn").forEach((b) => {
    b.onclick = () => {
      ListeSentiers.basculeGroupe(b.dataset.g);
      b.classList.toggle("actif");
      filtre();
    };
  });
  $("ftout").onchange = majTout;
  $("fexag").oninput = () => {
    T3D.setExag(+$("fexag").value);
    $("fexag-v").textContent = $("fexag").value;
    attenteExag = true;
  };
  $("btn-ensemble").onclick = () =>
    voler(new THREE.Vector3(0, 11000, 21000), new THREE.Vector3(0, 0, 0));
  $("btn-hotel").onclick = () =>
    voler(new THREE.Vector3(0, 420, 700), new THREE.Vector3(0, 0, 0));
  $("profil-fermer").onclick = () => {
    $("profil-boite").style.display = "none";
    Profil.fermer();
  };
  addEventListener("resize", () => {
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    rend.setSize(innerWidth, innerHeight);
    Profil.redimensionner();
  });

  $("chargement").style.display = "none";
  boucle();
}

function filtre() {
  const n = ListeSentiers.filtrer($("recherche").value, filtreType);
  $("compte").textContent = n + " sentier" + (n > 1 ? "s" : "") + " affiché" + (n > 1 ? "s" : "");
  if ($("ftout").checked) majTout();
}

// ---- Vol caméra animé (baseé sur le temps réel, pas les images :
//      correct même si l'écran est 30 Hz ou l'onglet throttlé) ----
function voler(pos, cible, duree = 1200) {
  vol = { p0: cam.position.clone(), t0: ctrl.target.clone(),
          p1: pos.clone(), t1: cible.clone(), debut: performance.now(), duree };
}

// ---- Sélection d'un sentier : tube 3D + vol + profil ----
function selectionner(i) {
  actif = i;
  ListeSentiers.marquerActif(i);
  const s = S[i];
  trace(s);
  const pts = s.pts.map((p) => T3D.monde(p[0], p[1], p[2], 6));
  let cx = 0, cy = 0, cz = 0;
  pts.forEach((p) => { cx += p.x; cy += p.y; cz += p.z; });
  cx /= pts.length; cy /= pts.length; cz /= pts.length;
  let rayon = 120;
  pts.forEach((p) => { rayon = Math.max(rayon, Math.hypot(p.x - cx, p.z - cz)); });
  const dist = rayon * 1.9 + 250;
  voler(new THREE.Vector3(cx, cy + dist * 0.75, cz + dist * 1.05),
        new THREE.Vector3(cx, cy, cz));

  $("profil-boite").style.display = "block";
  $("profil-titre").textContent = `${s.nom} — ${ListeSentiers.fmtDist(s.distance_m)} · ` +
    `D+ ${s.dplus_m} m · ${s.alt_min.toFixed(0)} → ${s.alt_max.toFixed(0)} m`;
  Profil.ouvrir($("profil-canvas"), s, (j) => {
    const p = T3D.monde(s.pts[j][0], s.pts[j][1], s.pts[j][2], 6);
    voler(new THREE.Vector3(p.x, p.y + 320, p.z + 520), p, 700);
  });
  requestAnimationFrame(() => Profil.redimensionner());
}

function trace(s) {
  if (selTube) {
    scene.remove(selTube);
    selTube.geometry.dispose(); selTube.material.dispose();
    selTube = null;
  }
  if (!s) return;
  const pts = s.pts.map((p) => T3D.monde(p[0], p[1], p[2], 6));
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, Math.min(2000, pts.length * 2), 7, 6, false);
  selTube = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffb840 }));
  scene.add(selTube);
}

// ---- Tous les sentiers (lignes fines, une couleur par type) ----
function majTout() {
  if (toutObj) {
    scene.remove(toutObj);
    toutObj.geometry.dispose(); toutObj.material.dispose();
    toutObj = null;
  }
  if (!$("ftout").checked) return;
  const txt = $("recherche").value;
  const vis = S.filter((s) => ListeSentiers.visible(s, txt, filtreType));
  let npts = 0, nidx = 0;
  vis.forEach((s) => { npts += s.pts.length; nidx += (s.pts.length - 1) * 2; });
  if (!npts) return;
  const pos = new Float32Array(npts * 3), col = new Float32Array(npts * 3);
  const idx = new Uint32Array(nidx);
  let po = 0, io = 0, co = 0;
  vis.forEach((s) => {
    const [r, g, b] = COUL[s.type] || [0.8, 0.8, 0.8];
    const base = po;
    s.pts.forEach((p) => {
      const v = T3D.monde(p[0], p[1], p[2], 6);
      pos[po++] = v.x; pos[po++] = v.y; pos[po++] = v.z;
      col[co++] = r; col[co++] = g; col[co++] = b;
    });
    for (let k = 0; k < s.pts.length - 1; k++) { idx[io++] = base + k; idx[io++] = base + k + 1; }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  toutObj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true }));
  scene.add(toutObj);
}

function etiqHotel() {
  const v = new THREE.Vector3(0, 95, 0).project(cam);   // au-dessus de la tête de l'épinglon
  const el = document.querySelector(".lbl");
  if (v.z > 1) { el.style.display = "none"; return; }
  el.style.display = "";
  el.style.left = ((v.x + 1) / 2 * innerWidth) + "px";
  el.style.top = ((1 - v.y) / 2 * innerHeight) + "px";
}

function boucle() {
  requestAnimationFrame(boucle);
  if (vol) {
    const k = Math.min(1, (performance.now() - vol.debut) / vol.duree);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // easeInOutQuad
    cam.position.lerpVectors(vol.p0, vol.p1, e);
    ctrl.target.lerpVectors(vol.t0, vol.t1, e);
    if (k >= 1) vol = null;
  }
  if (attenteExag) {
    T3D.maj();
    if (toutObj) majTout();
    if (actif >= 0) trace(S[actif]);
    attenteExag = false;
  }
  if (anneau) {   // pulsation de l'anneau au sol (marqueur hôtel)
    const t = performance.now() * 0.001;
    const k = 1 + 0.3 * Math.sin(t * 2.2);
    anneau.scale.set(k, k, 1);
    anneau.material.opacity = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.2));
  }
  Nav.maj();   // déplacement clavier (avant ctrl.update pour que la damping voie la nouvelle position)
  ctrl.update();
  Coordonnees.maj();   // hauteurs + positions écran des marqueurs GPS
  etiqHotel();
  rend.render(scene, cam);
}