"use strict";
// Module terrain 3D : maillage depuis height.bin (uint16, ligne 0 = nord),
// couleurs hypsométriques + masque disque (fondu sur 1,2 km). Utilisé par rando.js.
// Convention monde : x = est (+), z = -nord, y = (alt - h0) * exagération. Origine = hôtel.
window.T3D = (() => {
  let meta, H, scene, mesh, h0 = 0;
  let exag = 3, sale = true, STRIDE = 4, Hn = 0;
  let E0 = 0, N0 = 0, Rdisc = 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // Palette hypsométrique : altitude relative à l'hôtel -> couleur
  const PAL = [[-250, [26, 56, 40]], [-60, [62, 100, 52]], [0, [126, 138, 70]],
               [150, [176, 146, 86]], [350, [146, 98, 62]], [650, [196, 180, 158]]];
  function palette(dr) {
    if (dr <= PAL[0][0]) return PAL[0][1];
    for (let i = 1; i < PAL.length; i++)
      if (dr <= PAL[i][0]) {
        const [d0, c0] = PAL[i - 1], [d1, c1] = PAL[i], t = (dr - d0) / (d1 - d0);
        return [c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t,
                c0[2] + (c1[2] - c0[2]) * t].map((v) => v / 255);
      }
    return PAL[PAL.length - 1][1].map((v) => v / 255);
  }

  function init(m, h, sc) {
    meta = m; H = h; scene = sc;
    STRIDE = Math.max(2, Math.ceil(meta.nx / 2560));
    E0 = meta.xmin + meta.hotel_px[0] * meta.pas_m;
    N0 = meta.ymax - meta.hotel_px[1] * meta.pas_m;
    Rdisc = meta.rayon_px * meta.pas_m;
    h0 = elev(meta.hotel_px[0], meta.hotel_px[1]);
    construire();
  }

  function elev(px, py) {           // altitude (m) au pixel de la heightmap
    px = clamp(Math.round(px), 0, meta.nx - 1);
    py = clamp(Math.round(py), 0, meta.ny - 1);
    return meta.emin + H[py * meta.nx + px] / 65535 * (meta.emax - meta.emin);
  }

  function hauteure(E, N) {         // altitude (m) à un point GPS Lambert-93
    return elev((E - meta.xmin) / meta.pas_m, (meta.ymax - N) / meta.pas_m);
  }

  const wx = (E) => E - E0;         // monde : x = est
  const wz = (N) => -(N - N0);      // monde : z = -nord
  function facteur(x, z) {           // fondu du masque disque (1 = relief, 0 = plat)
    return clamp((Rdisc - Math.hypot(x, z)) / 1200, 0, 1);
  }
  function monde(E, N, alt, dy = 0) {   // coordonnées monde d'un point GPS + altitude
    const x = wx(E), z = wz(N);
    return new THREE.Vector3(x, (alt - h0) * exag * facteur(x, z) + dy, z);
  }

  function construire() {
    Hn = Math.floor(meta.nx / STRIDE);
    const [hcol, hrow] = meta.hotel_px;
    const geo = new THREE.BufferGeometry();
    const P = new Float32Array(Hn * Hn * 3);
    for (let r = 0, i = 0; r < Hn; r++)
      for (let c = 0; c < Hn; c++, i++) {
        P[i * 3] = (c * STRIDE - hcol) * meta.pas_m;
        P[i * 3 + 2] = (r * STRIDE - hrow) * meta.pas_m;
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
    mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial(
      { vertexColors: true, side: THREE.DoubleSide }));
    scene.add(mesh);
    maj();
  }

  function maj() {                  // hauteurs (y) + couleurs, appelé si exagération changée
    if (!sale) return;
    const pos = mesh.geometry.attributes.position;
    const col = mesh.geometry.attributes.color;
    const P = pos.array, C = col.array;
    const [hcol, hrow] = meta.hotel_px;
    for (let r = 0, i = 0; r < Hn; r++)
      for (let c = 0; c < Hn; c++, i++) {
        const h = elev(c * STRIDE, r * STRIDE) - h0;
        const x = (c * STRIDE - hcol) * meta.pas_m, z = (r * STRIDE - hrow) * meta.pas_m;
        const f = facteur(x, z);
        P[i * 3 + 1] = h * exag * f;
        const [cr, cg, cb] = palette(h);
        const t = f * f;            // hors disque : couleur du ciel (invisible)
        C[i * 3] = .62 + (cr - .62) * t; C[i * 3 + 1] = .75 + (cg - .75) * t;
        C[i * 3 + 2] = .91 + (cb - .91) * t;
      }
    pos.needsUpdate = true; col.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    sale = false;
  }

  function setExag(v) { exag = v; sale = true; }

  function yMonde(x, z) {           // altitude monde d'un point monde (x,z), exagération comprise
    const f = facteur(x, z);
    if (f <= 0) return 0;
    return (hauteure(x + E0, N0 - z) - h0) * exag * f;
  }

  return { init, maj, setExag, monde, wx, wz, elev, hauteure, yMonde,
           get h0() { return h0; }, get exag() { return exag; },
           get mesh() { return mesh; },
           get E0() { return E0; }, get N0() { return N0; },
           get Rdisc() { return Rdisc; } };
})();