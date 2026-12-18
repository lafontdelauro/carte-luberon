// Marqueurs 3D : villages (bleus), villes (violets), marchés (orange),
// waypoints (sombre), hôtel (rouge).
// Style cône+sphère+étiquette HTML projetée, comme dans coordonnees.js du viewer.
// Chaque marqueur porte un champ userData.role : 'village' | 'ville' | 'marche' | 'waypoint' | 'hotel'.
// Les étiquettes HTML sont ajoutées au conteneur #map (autour du canvas 3D),
// pour que leur position écran soit relative au canvas, même si la sidebar décale celui-ci.

var marqueurs3D = [];

// Conteneur des étiquettes 3D (= le div qui entoure le canvas)
function zoneLabels() {
    return document.getElementById("map");
}

// Un marqueur permanent « ville » (étiquette violette) existe-t-il déjà pour ce nom ?
// Carpentras et Apt sont à la fois de grandes villes (permanent) et des villes
// de marché (🛖) ou des étapes d'itinéraire (⚑) : on n'affiche qu'UN seul
// marqueur par nom — le permanent « ville » prime sur les temporaires.
function aMarqueurPermanent(nom) {
    for (var i = 0; i < marqueurs3D.length; i++) {
        if (marqueurs3D[i].userData.nom === nom && marqueurs3D[i].userData.role === "ville") return true;
    }
    return false;
}

// Crée un marqueur 3D + étiquette HTML.
// couleur3D : couleur Three.js (nombre) ; couleurCss : couleur de l'étiquette (texte CSS) ;
// role : 'village' | 'ville' | 'marche' | 'waypoint'. Le marqueur est déjà ajouté à
// marqueurs3D ici : l'appelant ne doit PAS le repousser.
function creerMarqueur(nom, couleur3D, couleurCss, role) {
    var T3D = window.T3D;
    if (!T3D) return null;

    // Anti-doublon : pas de 🛖/⚑ superposé à un marqueur « ville » permanent de même nom.
    if ((role === "marche" || role === "waypoint") && aMarqueurPermanent(nom)) return null;

    var pos = worldPos(nom, 0);
    if (!pos) return null;

    var in3D = inZone(pos.x, pos.z);
    // Décision : un point hors du disque 3D (34 km) n'a pas de relief sous ses pieds.
    // On ne crée donc NI cône ni étiquette flottante pour lui : il apparaît uniquement
    // dans la liste sidebar, avec le badge « hors zone 3D » (géré par panneaux3d.js).
    if (!in3D) return null;

    var grp = new THREE.Group();
    grp.position.copy(pos);

    // Cône
    var coneGeo = new THREE.ConeGeometry(8, 20, 8);
    var coneMat = new THREE.MeshLambertMaterial({ color: couleur3D, flatShading: true });
    var cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.y = 10;
    grp.add(cone);

    // Sphère
    var sphGeo = new THREE.SphereGeometry(6, 12, 8);
    var sphMat = new THREE.MeshLambertMaterial({ color: couleur3D });
    var sph = new THREE.Mesh(sphGeo, sphMat);
    sph.position.y = 24;
    grp.add(sph);

    // Étiquette HTML (espaces conservés ; préfixe selon le rôle)
    var lbl = document.createElement("div");
    lbl.className = "lbl3d";
    lbl.style.background = couleurCss;
    var texte = nom;
    if (role === "marche") texte = "🛖 " + texte;
    if (role === "waypoint") texte = "⚑ " + texte;
    // Grandes villes : pas d'emoji (demande Jo 18/12/2026, rendu « moins IA »).
    lbl.textContent = texte;
    // Villages, marchés et villes : cliquables → fiche Wikipedia (géré par fiche3d.js)
    if (role === "village" || role === "marche" || role === "ville") {
        lbl.classList.add("lbl-cliquable");
        lbl.setAttribute("data-nom", nom);
        lbl.title = nom;
    }
    zoneLabels().appendChild(lbl);

    grp.userData = { lbl: lbl, nom: nom, role: role, in3D: in3D };
    marqueurs3D.push(grp);
    T3D.mesh.parent.add(grp);

    return grp;
}

// Formate une altitude avec séparateur de milliers (FR : espace, EN : virgule).
function formateAlt(alt) {
    if (alt === undefined || alt === null || isNaN(alt)) return "";
    var n = Math.round(alt);
    var sep = (LANG === "en") ? "," : " ";
    var s = String(Math.abs(n)), groupes = [];
    while (s.length > 3) { groupes.unshift(s.slice(-3)); s = s.slice(0, -3); }
    groupes.unshift(s);
    return (n < 0 ? "-" : "") + groupes.join(sep) + " m";
}

// Étiquette « grand relief » (Mont Ventoux, Luberon, …) : label HTML SEUL, pas de cône 3D.
// Le groupe THREE ne sert que de support de position (rien de visible dans la scène) ;
// c'est updateLabels() qui projette le label à l'écran. dyLbl = décalage vertical (unités monde)
// avant projection (updateLabels lit grp.userData.dyLbl, défaut 40). Rôle « relief » : jamais
// masqué par la logique marchés/itinéraires (panneaux3d.js ne cible que le rôle « village »).
// Sous-ligne : hauteur max du relief (champ alt de data-reliefs.js), re-formatée au changement
// de langue par refreshReliefAlts() (appelé depuis i18n.js refreshLangPanels).
function creerEtiquetteRelief(nom, dyLbl) {
    var T3D = window.T3D;
    if (!T3D) return null;

    var pos = worldPos(nom, 0);
    if (!pos) return null;

    var grp = new THREE.Group();
    grp.position.copy(pos);

    var lbl = document.createElement("div");
    lbl.className = "lbl3d lbl-relief";
    lbl.appendChild(document.createTextNode("🏔️ " + nom));
    var alt = (window.GEO_RELIEFS && GEO_RELIEFS[nom]) ? GEO_RELIEFS[nom].alt : undefined;
    var altEl = null;
    if (alt !== undefined && alt !== null) {
        altEl = document.createElement("div");
        altEl.className = "lbl-alt";
        altEl.textContent = formateAlt(alt);
        lbl.appendChild(altEl);
    }
    zoneLabels().appendChild(lbl);

    grp.userData = { lbl: lbl, nom: nom, role: "relief", in3D: inZone(pos.x, pos.z), dyLbl: dyLbl, altEl: altEl };
    marqueurs3D.push(grp);
    T3D.mesh.parent.add(grp);

    return grp;
}

// Re-formate les hauteurs des étiquettes relief quand la langue change (séparateur FR/EN)
function refreshReliefAlts() {
    marqueurs3D.forEach(function(grp) {
        if (grp.userData.role !== "relief" || !grp.userData.altEl) return;
        var alt = (window.GEO_RELIEFS && GEO_RELIEFS[grp.userData.nom]) ? GEO_RELIEFS[grp.userData.nom].alt : undefined;
        if (alt !== undefined && alt !== null) grp.userData.altEl.textContent = formateAlt(alt);
    });
}

// Marqueur hôtel (épinglon rouge + anneau pulsant + faisceau)
function creerHotel() {
    var T3D = window.T3D;
    if (!T3D) return null;

    var pos = worldPos("Hôtel la font de lauro", 0);
    if (!pos) return null;

    var grp = new THREE.Group();
    grp.position.copy(pos);

    // Épinglon rouge
    var coneGeo = new THREE.ConeGeometry(10, 30, 12);
    var coneMat = new THREE.MeshLambertMaterial({ color: 0xd32f2f, emissive: 0x440000 });
    var cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.y = 15;
    grp.add(cone);

    // Anneau pulsant au sol
    var ringGeo = new THREE.RingGeometry(25, 40, 32);
    var ringMat = new THREE.MeshBasicMaterial({ color: 0xff6666, side: THREE.DoubleSide, transparent: true, opacity: 0.5 });
    var ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 2;
    grp.add(ring);

    // Faisceau vertical
    var beamGeo = new THREE.CylinderGeometry(1, 1, 200, 6);
    var beamMat = new THREE.MeshBasicMaterial({ color: 0xff9999, transparent: true, opacity: 0.3 });
    var beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 115;
    grp.add(beam);

    // Étiquette : logo de l'hôtel (détouré) + nom, plus d'emoji 🏨 (demande Jo 18/12/2026).
    var lbl = document.createElement("div");
    lbl.className = "lbl3d lbl-hotel";
    var logo = document.createElement("img");
    logo.src = "logo-hotel.png";
    logo.alt = "";
    logo.className = "logo-hotel";
    lbl.appendChild(logo);
    lbl.appendChild(document.createTextNode("Hôtel La Font de Lauro"));
    zoneLabels().appendChild(lbl);

    grp.userData = { lbl: lbl, ring: ring, beam: beam, nom: "Hôtel", role: "hotel" };
    marqueurs3D.push(grp);
    T3D.mesh.parent.add(grp);

    return grp;
}

// Retire réellement de la scène tous les marqueurs d'un rôle donné
// (scène + tableau marqueurs3D + étiquette du DOM).
function retirerMarqueursParRole(role) {
    for (var i = marqueurs3D.length - 1; i >= 0; i--) {
        var grp = marqueurs3D[i];
        if (grp.userData.role !== role) continue;
        if (grp.parent) grp.parent.remove(grp);
        if (grp.userData.lbl && grp.userData.lbl.parentNode) {
            grp.userData.lbl.parentNode.removeChild(grp.userData.lbl);
        }
        marqueurs3D.splice(i, 1);
    }
}

// Animation de l'anneau hôtel
function animateHotel() {
    var t = performance.now() * 0.001;
    marqueurs3D.forEach(function(grp) {
        if (grp.userData.ring) {
            var k = 1 + 0.3 * Math.sin(t * 2.2);
            grp.userData.ring.scale.set(k, k, 1);
            grp.userData.ring.material.opacity = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.2));
        }
    });
}

// Mise à jour des positions écran des étiquettes HTML.
// Les étiquettes sont filles du conteneur #map, dont le canvas remplit toute la zone :
// les coordonnées calculées ici (relatives au canvas) sont donc directement correctes.
function updateLabels(cam, renderer) {
    var w2 = renderer.domElement.width / renderer.getPixelRatio();
    var h2 = renderer.domElement.height / renderer.getPixelRatio();

    marqueurs3D.forEach(function(grp) {
        if (!grp.visible) { grp.userData.lbl.style.display = "none"; return; }
        var pos = grp.position.clone();
        pos.y += (grp.userData.dyLbl !== undefined ? grp.userData.dyLbl : 40); // au-dessus du marqueur (étiquettes relief : décalage personnalisé)
        var proj = pos.project(cam);
        if (proj.z > 1) { grp.userData.lbl.style.display = "none"; return; }
        grp.userData.lbl.style.display = "";
        grp.userData.lbl.style.left = ((proj.x + 1) / 2 * w2) + "px";
        grp.userData.lbl.style.top = ((1 - proj.y) / 2 * h2) + "px";
    });
}