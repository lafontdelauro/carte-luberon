"use strict";
// Relief 3D autour de La Font de Lauro (100 % local) — rayon lu dans meta.json.
// Données : points.js (window.POI_DATA), meta.json, height.bin (uint16, ligne 0 = nord).

const PD = window.POI_DATA;
const E0 = PD.hotel.E, N0 = PD.hotel.N;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

let meta, H, h0;                 // métadonnées, heightmap uint16, altitude de l'hôtel
let scene, cam, renderer, controls, terrain, ptsDet, ptsConn;
let Hn = 0;                      // côté de la grille affichée
let STRIDE = 4;                   // ajusté au démarrage selon meta.nx (grille ~2560 px)
let exag = 3, filtProf = 0, terrainSale = false;
let profTri = null;              // profondeurs triées décroissantes (filtre par préfixe)
let ordreDet = null;             // ordreDet[s] = index d'origine du détection n° s
let lbls = [];                   // étiquettes DOM {el, pos}
let vol = null;                  // animation de vol vers un point

// ---------- Géométrie / coordonnées ----------
function elev(px, py) {           // altitude (m) au pixel de la heightmap
  px = clamp(Math.round(px), 0, meta.nx - 1);
  py = clamp(Math.round(py), 0, meta.ny - 1);
  return meta.emin + H[py * meta.nx + px] / 65535 * (meta.emax - meta.emin);
}
const wx = (E) => E - E0;        // monde : x = est, z = -nord
const wz = (N) => -(N - N0);
const distKm = (E, N) => Math.hypot(E - E0, N - N0) / 1000;

// Palette hypsométrique : altitude relative à l'hôtel -> couleur
const PAL = [[-250, [26, 56, 40]], [-60, [62, 100, 52]], [0, [126, 138, 70]],
             [150, [176, 146, 86]], [350, [146, 98, 62]], [650, [196, 180, 158]]];
function palette(dr) {
  if (dr <= PAL[0][0]) return PAL[0][1];
  for (let i = 1; i < PAL.length; i++) {
    if (dr <= PAL[i][0]) {
      const [d0, c0] = PAL[i - 1], [d1, c1] = PAL[i], t = (dr - d0) / (d1 - d0);
      return [c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t,
              c0[2] + (c1[2] - c0[2]) * t].map((v) => v / 255);
    }
  }
  return PAL[PAL.length - 1][1].map((v) => v / 255);
}
const COUL = { aven: [1, .42, .12], grotte: [1, .68, .1], source: [.35, .7, 1],
               village: [.45, .92, .45], rocher: [.8, .5, 1], arche: [.8, .5, 1] };

// ---------- Terrain ----------
function buildTerrain() {
  Hn = Math.floor(meta.nx / STRIDE);
  const [hcol, hrow] = meta.hotel_px;
  const geo = new THREE.BufferGeometry();
  const P = new Float32Array(Hn * Hn * 3);
  for (let r = 0, i = 0; r < Hn; r++)
    for (let c = 0; c < Hn; c++, i++) {
      P[i * 3] = (c * STRIDE - hcol) * meta.pas_m;      // mètres monde vrais (x = est)
      P[i * 3 + 2] = (r * STRIDE - hrow) * meta.pas_m;  // (z = -nord), origine hôtel
    }
  const idx = new Uint32Array((Hn - 1) * (Hn - 1) * 6);
  let k = 0;
  for (let r = 0; r < Hn - 1; r++)
    for (let c = 0; c < Hn - 1; c++) {
      const a = r * Hn + c;
      idx[k++] = a; idx[k++] = a + Hn; idx[k++] = a + 1;
      idx[k++] = a + 1; idx[k++] = a + Hn; idx[k++] = a + Hn + 1;
    }
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(Hn * Hn * 3), 3));
  terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial(
    { vertexColors: true, side: THREE.DoubleSide }));
  scene.add(terrain);
  updateTerrain();
}

function updateTerrain() {         // hauteur (y) + couleur hypsométrique, puis normales
  const pos = terrain.geometry.attributes.position;
  const col = terrain.geometry.attributes.color;
  const P = pos.array, C = col.array;
  const [hcol, hrow] = meta.hotel_px;
  const Rdisc = meta.rayon_px * meta.pas_m;   // masque : au-delà du rayon, terrain à plat y=0
  for (let r = 0, i = 0; r < Hn; r++)
    for (let c = 0; c < Hn; c++, i++) {
      const h = elev(c * STRIDE, r * STRIDE) - h0;   // pixel c échantillonne la colonne STRIDE·c
      const x = (c * STRIDE - hcol) * meta.pas_m, z = (r * STRIDE - hrow) * meta.pas_m;
      const f = clamp((Rdisc - Math.hypot(x, z)) / 1200, 0, 1);   // fondu sur 1,2 km
      P[i * 3 + 1] = h * exag * f;
      const [cr, cg, cb] = palette(h);
      const t = f * f;                     // hors disque : couleur du ciel (invisible)
      C[i * 3] = .62 + (cr - .62) * t; C[i * 3 + 1] = .75 + (cg - .75) * t;
      C[i * 3 + 2] = .91 + (cb - .91) * t;
    }
  pos.needsUpdate = true; col.needsUpdate = true;
  terrain.geometry.computeVertexNormals();
  terrainSale = false;
}

// ---------- Points ----------
function buildPoints() {
  const d = PD.detectes, n = d.length;
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3);
  const prof = new Float64Array(n);
  for (let i = 0; i < n; i++) prof[i] = d[i].profondeur_m;
  const ordre = Array.from({ length: n }, (_, i) => i)
    .sort((a, b) => prof[b] - prof[a]);           // tri profond -> faible (filtre = préfixe)
  ordreDet = ordre;
  profTri = ordre.map((i) => prof[i]);
  for (let s = 0; s < n; s++) {
    const i = ordre[s], p = d[i];
    P[s * 3] = wx(p.E);
    P[s * 3 + 1] = elev((p.E - meta.xmin) / meta.pas_m,
                        (meta.ymax - p.N) / meta.pas_m) - h0 + 10;
    P[s * 3 + 2] = wz(p.N);
    const t = clamp((p.profondeur_m - 1) / 11, 0, 1);   // bleu -> rouge
    C[s * 3] = .16 + .74 * t; C[s * 3 + 1] = .35 * (1 - t) + .1 * t;
    C[s * 3 + 2] = .86 * (1 - t) + .12 * t;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(C, 3));
  ptsDet = new THREE.Points(geo, new THREE.PointsMaterial(
    { vertexColors: true, size: 6, sizeAttenuation: false }));
  ptsDet.visible = false;   // masqué au démarrage : on voit d'abord la montagne, pas les points
  scene.add(ptsDet);

  const k = PD.connus, m = k.length;
  const K = new Float32Array(m * 3), L = new Float32Array(m * 3);
  for (let i = 0; i < m; i++) {
    const p = k[i];
    K[i * 3] = wx(p.E);
    K[i * 3 + 1] = elev((p.E - meta.xmin) / meta.pas_m,
                         (meta.ymax - p.N) / meta.pas_m) - h0 + 40;
    K[i * 3 + 2] = wz(p.N);
    const c = COUL[p.type] || [1, .85, .2];
    L[i * 3] = c[0]; L[i * 3 + 1] = c[1]; L[i * 3 + 2] = c[2];
  }
  const geo2 = new THREE.BufferGeometry();
  geo2.setAttribute("position", new THREE.BufferAttribute(K, 3));
  geo2.setAttribute("color", new THREE.BufferAttribute(L, 3));
  ptsConn = new THREE.Points(geo2, new THREE.PointsMaterial(
    { vertexColors: true, size: 14, sizeAttenuation: false }));
  scene.add(ptsConn);
}

function appliquerFiltre() {       // masque les détections trop peu profondes (préfixe trié)
  if (!profTri) return;
  let c = profTri.length;
  while (c > 0 && profTri[c - 1] < filtProf) c--;
  ptsDet.geometry.setDrawRange(0, c);
  $("ndet-v").textContent = c;
}

// ---------- Étiquettes DOM + liste des lieux ----------
function construireUI() {
  const liste = $("poilist");
  PD.connus.forEach((p, i) => {
    const el = document.createElement("div");
    el.className = "lbl"; el.textContent = p.nom;
    document.body.appendChild(el);
    lbls.push({ el, pos: new THREE.Vector3(wx(p.E), 60, wz(p.N)), i });
    el.onclick = () => allerA(i);

    const it = document.createElement("div");
    it.className = "poi";
    it.innerHTML = `<div class="nom">${p.nom}` +
      (p.corroboré ? `<span class="badge ok">détecté à ${p.dist_detection_m} m</span>`
                   : `<span class="badge">non détecté</span>`) +
      `</div><div class="det">${p.type} · ${distKm(p.E, p.N).toFixed(1)} km de l'hôtel · ` +
      `GPS ${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}</div>`;
    it.onclick = () => allerA(i);
    liste.appendChild(it);
  });
  $("nconnus").textContent = PD.connus.length;

  const el = document.createElement("div");
  el.className = "lbl hotel"; el.textContent = "🏨 " + PD.hotel.nom;
  document.body.appendChild(el);
  lbls.push({ el, pos: new THREE.Vector3(0, 80, 0), i: -1 });
}

function allerVue(px, py, pz, tx, ty, tz) {   // vol de caméra vers une vue prédéfinie
  vol = { t0: performance.now(), dur: 900,
          c0: controls.target.clone(), c1: new THREE.Vector3(tx, ty, tz),
          p0: cam.position.clone(), p1: new THREE.Vector3(px, py, pz) };
}

function allerA(i) {               // vol de caméra vers un lieu connu (i = -1 : hôtel)
  const p = i < 0 ? { E: E0, N: N0 } : PD.connus[i];
  const cible = new THREE.Vector3(wx(p.E), 0, wz(p.N));
  const dir = cam.position.clone().sub(controls.target).normalize();
  vol = { t0: performance.now(), dur: 900,
          c0: controls.target.clone(), c1: cible,
          p0: cam.position.clone(),
          p1: cible.clone().add(dir.multiplyScalar(2600)).setY(Math.max(1800, cible.y + 1800)) };
  document.querySelectorAll(".poi").forEach((e, j) => e.classList.toggle("actif", j === i));
}

// ---------- Interaction : clic sur un point ----------
function poserClic(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  const v = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1,
                              -((ev.clientY - r.top) / r.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  // seuil de clic adapté à la distance de zoom (en mètres monde)
  ray.params.Points.threshold =
    Math.max(20, cam.position.distanceTo(controls.target) * 0.02);
  ray.setFromCamera(v, cam);
  const hitC = ray.intersectObject(ptsConn)[0];
  if (hitC) { montrerInfobulle(ev, PD.connus[hitC.index], true); return; }
  if ($("fdet").checked) {
    const hit = ray.intersectObject(ptsDet)[0];
    if (hit && hit.index !== undefined && hit.index < ptsDet.geometry.drawRange.count) {
      montrerInfobulle(ev, PD.detectes[ordreDe(hit.index)], false);
      return;
    }
  }
  $("infobulle").style.display = "none";
}
function ordreDe(s) { return ordreDet[s]; }

function montrerInfobulle(ev, p, estConnu) {
  const b = $("infobulle");
  b.innerHTML = estConnu
    ? `<b>${p.nom}</b> (${p.type})<br>${p.note || ""}<br>` +
      `GPS : ${p.lat.toFixed(5)}, ${p.lon.toFixed(5)} · à ${distKm(p.E, p.N).toFixed(1)} km de l'hôtel<br>` +
      (p.corroboré ? `<span style="color:#7ddf9a">✔ Détection MNT à ${p.dist_detection_m} m` +
        ` (profondeur confirmée par le relief)</span>` : "Pas de détection MNT à proximité") +
      `<br><span style="color:#889">Source : ${p.source}</span>`
    : `<b>Détection MNT</b><br>Profondeur : ${p.profondeur_m} m · surface ≈ ${p.aire_m2} m²<br>` +
      `GPS : ${p.lat.toFixed(5)}, ${p.lon.toFixed(5)} · à ${p.dist_km} km de l'hôtel<br>` +
      `<span style="color:#889">Creux détecté dans le MNT (TPI). À vérifier sur le terrain : ` +
      `aven, doline, fosse de carrière…</span>`;
  b.style.display = "block";
  b.style.left = Math.min(ev.clientX + 12, innerWidth - 320) + "px";
  b.style.top = Math.min(ev.clientY + 12, innerHeight - 140) + "px";
}

// ---------- Boucle ----------
function boucle(t) {
  requestAnimationFrame(boucle);
  if (terrainSale) updateTerrain();
  if (vol) {
    const k = clamp((t - vol.t0) / vol.dur, 0, 1), e = 1 - (1 - k) ** 3;
    controls.target.lerpVectors(vol.c0, vol.c1, e);
    cam.position.lerpVectors(vol.p0, vol.p1, e);
    if (k >= 1) vol = null;
  }
  controls.update();
  // Étiquettes : projection écran, masquées si derrière la caméra
  const v = new THREE.Vector3();
  for (const L of lbls) {
    v.copy(L.pos).applyMatrix4(cam.matrixWorldInverse);
    if (v.z > -100) { L.el.style.display = "none"; continue; }
    v.copy(L.pos).project(cam);
    L.el.style.display = ($("flbl").checked) ? "" : "none";
    L.el.style.left = ((v.x + 1) / 2 * innerWidth) + "px";
    L.el.style.top = ((1 - v.y) / 2 * innerHeight) + "px";
  }
  renderer.render(scene, cam);
}

// ---------- Démarrage ----------
async function fetchProgressif(url, surProgres) {
  const res = await fetch(url, { cache: "no-store" });
  const total = +res.headers.get("Content-Length") || 1;
  const rd = res.body.getReader();
  const chunks = []; let reçu = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    chunks.push(value); reçu += value.length;
    surProgres(reçu / total);
  }
  const buf = new Uint8Array(reçu);
  let o = 0; for (const c of chunks) { buf.set(c, o); o += c.length; }
  return buf.buffer;
}
const etat = (txt, p) => { $("etat").textContent = txt;
  if (p !== undefined) $("barre").firstElementChild.style.width = (p * 100).toFixed(0) + "%"; };

async function demarrer() {
  etat("Métadonnées…", 0);
  meta = await (await fetch("meta.json", { cache: "no-store" })).json();
  // Adaptation au rayon : grille affichée ~2560 px de côté, titres, mise en échelle
  STRIDE = Math.max(2, Math.ceil(meta.nx / 2560));
  const kmRayon = Math.round(meta.rayon_px * meta.pas_m / 1000);
  const kRayon = kmRayon / 10;   // 1 = repère validé à 10 km ; 1,5 = disque 15 km
  document.title = `Relief 3D — rayon ${kmRayon} km autour de La Font de Lauro`;
  document.querySelector("#panneau h1").textContent = `Relief 3D — rayon ${kmRayon} km`;
  etat("Relief (height.bin)…", 0);
  H = new Uint16Array(await fetchProgressif("height.bin", (p) => etat("Relief…", p * .9)));
  etat("Construction de la scène…", .95);
  await new Promise((r) => setTimeout(r, 30));

  h0 = elev(meta.hotel_px[0], meta.hotel_px[1]);
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9dc0e8);
  scene.fog = new THREE.Fog(0x9dc0e8, 22000 * kRayon, 60000 * kRayon);
  cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 10, 200000);
  cam.position.set(-6000, 3500, 6000);  // échelle mètres vrais : 6 km à l'ouest, 6 km au sud, 3,5 km de haut
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  $("vue").appendChild(renderer.domElement);
  controls = new THREE.OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .1;
  controls.maxPolarAngle = Math.PI * .495;
  controls.minDistance = 150; controls.maxDistance = 90000;
  controls.target.set(2000, 200, -2500);  // vise le piémont du Luberon vers l'est-nord-est

  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x5a4a32, .75));
  const soleil = new THREE.DirectionalLight(0xfff0d8, .95);
  soleil.position.set(-9000, 14000, 9000);
  scene.add(soleil);

  buildTerrain(); buildPoints(); construireUI();
  appliquerFiltre();
  etat("Prêt — molette = zoom, clic+glisser = tourner · " + PD.nb_detectes + " détections masquées (case « Points détectés » pour les voir)", 1);

  $("stats").innerHTML =
    `Hôtel : <b>${h0.toFixed(0)} m</b> d'altitude<br>` +
    `Zone : ${meta.emin.toFixed(0)}–${meta.emax.toFixed(0)} m · ${PD.nb_detectes} détections<br>` +
    `Généré le ${PD.genere_le} · MNT LiDAR HD 0,5 m (IGN)`;

  // Événements UI
  $("fprof").oninput = (e) => { filtProf = +e.target.value;
    $("fprof-v").textContent = filtProf; appliquerFiltre(); };
  $("fexag").oninput = (e) => { exag = +e.target.value;
    $("fexag-v").textContent = exag; terrainSale = true; };
  $("fdet").onchange = (e) => { ptsDet.visible = e.target.checked; };

  // Vues prédéfinies (est = +x, sud = +z, nord = -z ; origine à l'hôtel)
  // Le relief vrai ( Luberon 400-670 m ) est à l'EST et au NORD-EST (Gordes, Venasque) ;
  // le sud (Comtat vers Cavaillon) est plat.
  const VUES = {
    ensemble: [-12500 * kRayon, 9500 * kRayon, 12500 * kRayon, 0, 0, 0],
    hotel:    [0, 700, 1500, 0, 100, -1500],
    luberon:  [2000, 800, 6000, 4000, 1000, -3000],
    fontaine: null,   // rempli ci-dessous si le point existe
  };
  const iFnt = PD.connus.findIndex((p) => /fontaine/i.test(p.nom));
  if (iFnt >= 0) {
    const p = PD.connus[iFnt];
    const x = wx(p.E), z = wz(p.N);
    VUES.fontaine = [x - 2000, 1600, z + 2600, x, 100, z - 800];
  }
  document.querySelectorAll(".vb").forEach((b) => {
    b.onclick = () => {
      const v = VUES[b.dataset.v];
      if (v) allerVue(v[0], v[1], v[2], v[3], v[4], v[5]);
      else allerA(iFnt);
    };
  });
  let down = null;
  renderer.domElement.addEventListener("pointerdown", (e) => down = [e.clientX, e.clientY]);
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) poserClic(e);
    down = null;
  });
  addEventListener("resize", () => {
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  $("chargement").style.display = "none";
  window.__relief = {
    get terrain() { return terrain; }, get cam() { return cam; },
    get controls() { return controls; },
    get H() { return H; }, get meta() { return meta; },
    get h0() { return h0; }, scene: null,
  };
  requestAnimationFrame(boucle);
}

demarrer().catch((e) => {
  $("etat").textContent = "Erreur : " + e.message + " — lancez via lancer_visualiseur.bat (pas en double-clic du fichier).";
  console.error(e);
});