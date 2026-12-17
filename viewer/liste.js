"use strict";
// Liste des sentiers : recherche + filtres par type + 2 groupes géographique
// (« Monts de Vaucluse » = nord de l'hôtel, « Luberon » = sud), clic = sélection.
// Données : window.SENTIERS.sentiers (généré par telecharger_sentiers.py).
window.ListeSentiers = (() => {
  let S = [], els = [], onSelect = null;
  const tetes = {};
  const grp = { ventoux: true, luberon: true };   // boutons de tri par groupe
  const CLS = { "pédestre": "ped", "VTT": "vtt", "mixte": "mixte" };
  const GROUPES = [["ventoux", "Monts de Vaucluse"], ["luberon", "Luberon"]];
  const LIB = { ventoux: "Monts de Vaucluse", luberon: "Luberon" };
  const cleDe = (s) => (s.massif === "luberon" ? "luberon" : "ventoux");

  function fmtDist(m) {
    return m >= 1000 ? (m / 1000).toFixed(1).replace(".", ",") + " km" : m + " m";
  }

  function construire(conteneur, cb) {
    S = window.SENTIERS.sentiers;
    onSelect = cb;
    const parGroupe = { ventoux: [], luberon: [] };
    S.forEach((s, i) => {
      const el = document.createElement("div");
      el.className = "sent";
      const ref = s.ref ? ` <span style="color:#8fb">« ${s.ref} »</span>` : "";
      el.innerHTML =
        `<div class="nom">${s.nom}${ref}` +
        `<span class="badge ${CLS[s.type] || ""}">${s.type}</span></div>` +
        `<div class="det">${fmtDist(s.distance_m)} · D+ ${s.dplus_m} m · ` +
        `${s.alt_min.toFixed(0)} → ${s.alt_max.toFixed(0)} m` +
        (s.reseau ? ` · réseau ${s.reseau}` : "") + `</div>`;
      el.onclick = () => onSelect(i);
      els[i] = el;
      parGroupe[cleDe(s)].push(el);
    });
    // Un titre collant (sticky) par groupe, suivi de ses sentiers.
    GROUPES.forEach(([cle, libelle]) => {
      const h = document.createElement("div");
      h.className = "grp";
      h.textContent = libelle;
      tetes[cle] = h;
      conteneur.appendChild(h);
      parGroupe[cle].forEach((el) => conteneur.appendChild(el));
    });
  }

  function basculeGroupe(cle) {   // active/désactive un groupe ; renvoie le nouvel état
    grp[cle] = !grp[cle];
    return grp[cle];
  }

  function visible(s, txt, type) {
    if (!grp[cleDe(s)]) return false;
    if (type !== "tous" && s.type !== type) return false;
    if (!txt) return true;
    // La recherche porte aussi sur le groupe : « ventoux » / « luberon » filtrent.
    return (s.nom + " " + s.ref + " " + s.reseau + " " + LIB[cleDe(s)]).toLowerCase().includes(txt);
  }

  function filtrer(txt, type) {     // masque les éléments non correspondants ; renvoie le compte
    txt = txt.trim().toLowerCase();
    const nG = { ventoux: 0, luberon: 0 };
    let n = 0;
    S.forEach((s, i) => {
      const ok = visible(s, txt, type);
      els[i].style.display = ok ? "" : "none";
      if (ok) { n++; nG[cleDe(s)]++; }
    });
    GROUPES.forEach(([cle, libelle]) => {
      tetes[cle].textContent = `${libelle} (${nG[cle]})`;
      tetes[cle].style.display = nG[cle] ? "" : "none";  // titre caché si groupe vide
    });
    return n;
  }

  function marquerActif(i) {
    els.forEach((e, j) => e.classList.toggle("actif", j === i));
  }

  return { construire, filtrer, marquerActif, visible, basculeGroupe, fmtDist };
})();