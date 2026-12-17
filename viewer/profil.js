"use strict";
// Profil d'altitude d'un sentier : canvas 2D, x = distance parcourue, y = altitude.
// Survol = curseur ; clic = callback (vol caméra vers le point du tracé).
window.Profil = (() => {
  let cv, ctx, s = null, cum = null, long = 1;
  let W = 0, Hh = 0, survol = -1, auClic = null;
  const M = { g: 58, d: 16, h: 26, b: 30 };   // marges (gauche, droite, haut, bas)

  function ouvrir(canvas, sentier, clic) {
    cv = canvas; ctx = cv.getContext("2d"); s = sentier; auClic = clic || null;
    const n = s.pts.length;
    cum = new Float64Array(n);
    for (let i = 1; i < n; i++)
      cum[i] = cum[i - 1] +
        Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]);
    long = cum[n - 1] || 1;
    survol = -1;
    if (!cv._accroche) {
      cv._accroche = true;
      cv.addEventListener("mousemove", (e) => { survol = idxDe(e); dessiner(); });
      cv.addEventListener("mouseleave", () => { survol = -1; dessiner(); });
      cv.addEventListener("click", (e) => {
        const i = idxDe(e);
        if (i >= 0 && auClic) auClic(i);
      });
    }
    redimensionner();
  }

  function fermer() {
    s = null; cum = null;
    if (ctx) ctx.clearRect(0, 0, W, Hh);
  }

  function redimensionner() {
    if (!cv) return;
    const d = devicePixelRatio || 1;
    W = cv.clientWidth; Hh = cv.clientHeight;
    if (W < 10 || Hh < 10) return;
    cv.width = Math.round(W * d); cv.height = Math.round(Hh * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    dessiner();
  }

  function idxDe(e) {              // index du point sous la souris (recherche dichotomique)
    if (!s || !cum) return -1;
    const r = cv.getBoundingClientRect();
    const t = (e.clientX - r.left - M.g) / (W - M.g - M.d);
    if (t < -0.03 || t > 1.03) return -1;
    const d = Math.max(0, Math.min(1, t)) * long;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m + 1; else hi = m; }
    return lo;
  }

  const X = (i) => M.g + (cum[i] / long) * (W - M.g - M.d);
  function Y(alt) {
    const a0 = s.alt_min - 12, a1 = s.alt_max + 12;
    return Hh - M.b - (alt - a0) / (a1 - a0) * (Hh - M.h - M.b);
  }

  function pasJoli(cible) {        // pas « rond » pour les graduations (1, 2, 5 × 10^n)
    const pow = Math.pow(10, Math.floor(Math.log10(cible)));
    for (const m of [1, 2, 5, 10]) if (cible <= m * pow) return m * pow;
    return 10 * pow;
  }

  function dessiner() {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, Hh);
    if (!s || !cum) return;
    const gauche = M.g, droite = W - M.d, haut = M.h, bas = Hh - M.b;
    ctx.font = '11px "Segoe UI", sans-serif';

    // --- graduations altitude (lignes horizontales) ---
    const a0 = s.alt_min - 12, a1 = s.alt_max + 12;
    const pasA = pasJoli((a1 - a0) / 4);
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (let a = Math.ceil(a0 / pasA) * pasA; a <= a1; a += pasA) {
      const y = Y(a);
      ctx.strokeStyle = "rgba(120,140,200,.18)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(gauche, y); ctx.lineTo(droite, y); ctx.stroke();
      ctx.fillStyle = "#8fa"; ctx.fillText(a.toFixed(0) + " m", gauche - 6, y);
    }
    // --- graduations distance (lignes verticales) ---
    const pasD = pasJoli((long / 1000) / 8);   // en km : ~8 graduations, pas rond (1, 2 ou 5 km…)
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (let km = 0; km <= long / 1000 + 1e-9; km += pasD) {
      const i = Math.min(cum.length - 1,
        Math.round(km * 1000 / long * (cum.length - 1)));
      const x = X(i);
      ctx.strokeStyle = "rgba(120,140,200,.14)";
      ctx.beginPath(); ctx.moveTo(x, haut); ctx.lineTo(x, bas); ctx.stroke();
      ctx.fillStyle = "#8fa";
      ctx.fillText(pasD < 1 ? km.toFixed(1) + " km" : km.toFixed(0) + " km", x, bas + 6);
    }

    // --- courbe : aire remplie + trait ---
    const n = s.pts.length;
    const pas = Math.max(1, Math.floor(n / Math.max(200, W)));  // ~1 point par pixel
    ctx.beginPath();
    ctx.moveTo(X(0), bas);
    for (let i = 0; i < n; i += pas) ctx.lineTo(X(i), Y(s.pts[i][2]));
    ctx.lineTo(X(n - 1), bas);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,184,64,.16)";
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < n; i += pas) {
      const x = X(i), y = Y(s.pts[i][2]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "#ffb840"; ctx.lineWidth = 2;
    ctx.stroke();

    // --- curseur de survol ---
    if (survol >= 0 && survol < n) {
      const x = X(survol), y = Y(s.pts[survol][2]);
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, haut); ctx.lineTo(x, bas); ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
      const txt = `${(cum[survol] / 1000).toFixed(2).replace(".", ",")} km · ` +
                  `${s.pts[survol][2].toFixed(0)} m`;
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      const l = ctx.measureText(txt).width;
      const tx = Math.min(Math.max(x - l / 2 - 5, gauche), droite - l - 10);
      ctx.fillStyle = "rgba(10,14,28,.9)";
      ctx.fillRect(tx, Math.max(2, y - 26), l + 10, 18);
      ctx.fillStyle = "#ffd27f"; ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillText(txt, tx + 5, Math.max(4, y - 24));
    }
  }

  return { ouvrir, fermer, redimensionner };
})();