// Itinéraires 3D : segments droits entre waypoints, densifiés et drapés sur le relief.
// Sémantique identique à la carte plate (casing sombre + ligne pointillée jaune + flèches).

var lignesRoutes = {}; // numRoute -> { casing, ligne, flèches }

// Densifie un segment de A à B en N points interpolés, drapés sur le relief
function densifieSegment(A, B, N) {
    var pts = [];
    for (var i = 0; i <= N; i++) {
        var f = i / N;
        var x = A.x + (B.x - A.x) * f;
        var z = A.z + (B.z - A.z) * f;
        var E = window.T3D.E0 + x;
        var Ncoord = window.T3D.N0 - z;
        var alt = window.T3D.hauteure(E, Ncoord);
        var y = window.T3D.monde(E, Ncoord, alt, 0).y;
        pts.push(new THREE.Vector3(x, y + 15, z)); // 15 m au-dessus du relief
    }
    return pts;
}

// Crée la ligne complète d'une route (casing + ligne + flèches)
function creerItineraire3D(numRoute, waypoints) {
    var T3D = window.T3D;
    if (!T3D) return null;

    // Convertit chaque waypoint en position monde
    var positions = [];
    for (var i = 0; i < waypoints.length; i++) {
        var pos = worldPos(waypoints[i].nom, 0);
        if (!pos) {
            console.warn("Waypoint introuvable :", waypoints[i].nom);
            continue;
        }
        positions.push(pos);
    }

    if (positions.length < 2) return null;

    // Densifie chaque segment et construit les géométries
    var allPts = [];
    for (var i = 0; i < positions.length - 1; i++) {
        var segPts = densifieSegment(positions[i], positions[i + 1], 20);
        for (var j = 0; j < segPts.length; j++) {
            // Évite les doublons aux jonctions
            if (allPts.length === 0 || !allPts[allPts.length - 1].equals(segPts[j])) {
                allPts.push(segPts[j]);
            }
        }
    }

    // Casing (sombre, épais)
    var casingGeo = new THREE.BufferGeometry().setFromPoints(allPts);
    var casingMat = new THREE.LineBasicMaterial({ color: 0x1a237e, linewidth: 2 });
    var casing = new THREE.Line(casingGeo, casingMat);
    casing.position.y = -3; // légèrement en dessous
    T3D.mesh.parent.add(casing);

    // Ligne principale (jaune pointillée)
    var ligneGeo = new THREE.BufferGeometry().setFromPoints(allPts);
    var ligneMat = new THREE.LineDashedMaterial({
        color: 0xfff176,
        dashSize: 60,
        gapSize: 30,
        linewidth: 1
    });
    var ligne = new THREE.Line(ligneGeo, ligneMat);
    ligne.computeLineDistances();
    T3D.mesh.parent.add(ligne);

    // Flèches directionnelles (tous les 5 points)
    var fleches = [];
    for (var i = 2; i < allPts.length; i += 5) {
        var prev = allPts[i - 2];
        var cur = allPts[i];
        var dir = new THREE.Vector3().subVectors(cur, prev).normalize();
        var arrowGeo = new THREE.ConeGeometry(8, 24, 4);
        var arrowMat = new THREE.MeshLambertMaterial({ color: 0x114d5f });
        var arrow = new THREE.Mesh(arrowGeo, arrowMat);
        arrow.position.copy(cur);
        // Oriente le cône dans la direction
        var axis = new THREE.Vector3(0, 1, 0);
        var quat = new THREE.Quaternion().setFromUnitVectors(axis, dir);
        arrow.quaternion.copy(quat);
        T3D.mesh.parent.add(arrow);
        fleches.push(arrow);
    }

    lignesRoutes[numRoute] = { casing: casing, ligne: ligne, fleches: fleches };
    return lignesRoutes[numRoute];
}

// Affiche/masque une route
function setRouteVisible(numRoute, visible) {
    var r = lignesRoutes[numRoute];
    if (!r) return;
    r.casing.visible = visible;
    r.ligne.visible = visible;
    r.fleches.forEach(function(f) { f.visible = visible; });
}

// Masque toutes les routes
function clearAllRoutes() {
    Object.keys(lignesRoutes).forEach(function(k) { setRouteVisible(k, false); });
}

// Affiche uniquement une route (masque les autres)
function showOnlyRoute(numRoute) {
    Object.keys(lignesRoutes).forEach(function(k) {
        setRouteVisible(k, k === numRoute);
    });
}