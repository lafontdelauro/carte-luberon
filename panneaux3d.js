// Panneaux de la sidebar 3D : itinéraire sélectionné + marchés du jour.
// À charger APRÈS data.js, geo3d.js, marqueurs3d.js, itineraires3d.js.
// Les marqueurs portent un champ userData.role : 'village' | 'marche' | 'waypoint' | 'hotel'.
// creerMarqueur() ajoute déjà le marqueur à marqueurs3D : ne pas le repousser ici.

// --- Mise à jour itinéraire ---
function updateRoute() {
    clearTransientLayers3D();
    document.getElementById('market-info').style.display = 'none';
    document.getElementById('route-info').style.display = 'none';

    var selectedRoute = document.getElementById('routeSelect').value;

    if (selectedRoute === 'none') {
        // Aucun itinéraire : afficher tous les villages 3D
        showAllVillages3D();
        return;
    }

    // Synchronisation : l'autre menu repasse sur "none"
    document.getElementById('marketSelect').value = 'none';

    var route = DATA.routes[selectedRoute];
    var routeNames = route.points.map(function(p) { return p.name; });

    // N'afficher que les villages de cet itinéraire (marqueurs 3D permanents)
    marqueurs3D.forEach(function(grp) {
        if (grp.userData.role === 'village') {
            grp.visible = routeNames.indexOf(grp.userData.nom) !== -1;
            grp.userData.lbl.style.display = grp.visible ? "" : "none";
        }
    });

    // Repères de passage : villes du trajet qui ne sont PAS des « villages »
    // (ex. Pont Julien, Coustellet) — style différent, affichés tant que la route est active.
    var villageNames = DATA.villages.map(function(v) { return v.name; });
    var waypointSeen = {};
    route.points.forEach(function(p) {
        if (p.name === 'Hôtel' || villageNames.indexOf(p.name) !== -1 || waypointSeen[p.name]) return;
        waypointSeen[p.name] = true;
        creerMarqueur(p.name, 0x114d5f, "#114d5f", "waypoint"); // déjà poussé dans marqueurs3D
    });

    // Afficher la ligne de route 3D
    creerItineraire3D(selectedRoute, route.points.map(function(p) { return { nom: p.name }; }));
    showOnlyRoute(selectedRoute);

    // Panneau route-info
    var routeInfoDiv = document.getElementById('route-info');
    routeInfoDiv.innerHTML = '<p><strong>' + route.label + '</strong></p>' + buildRouteList3D(route.points);
    routeInfoDiv.style.display = 'block';
}

// --- Aide : retrouver les coordonnées d'un village de marché ---
function findVillage3D(name) {
    for (var i = 0; i < DATA.villages.length; i++) {
        if (DATA.villages[i].name === name) return DATA.villages[i];
    }
    for (var j = 0; j < DATA.marketVillages.length; j++) {
        if (DATA.marketVillages[j].name === name) return DATA.marketVillages[j];
    }
    return null;
}

// --- Mise à jour marchés ---
function updateMarket() {
    clearTransientLayers3D();
    document.getElementById('market-info').style.display = 'none';
    document.getElementById('route-info').style.display = 'none';

    var selectedDay = document.getElementById('marketSelect').value;

    if (selectedDay === 'none') {
        showAllVillages3D();
        return;
    }

    // Synchronisation : l'autre menu repasse sur "none"
    document.getElementById('routeSelect').value = 'none';

    // Masquer tous les marqueurs de villages 3D (seuls les marchés sont affichés)
    marqueurs3D.forEach(function(grp) {
        if (grp.userData.role === 'village') {
            grp.visible = false;
            grp.userData.lbl.style.display = "none";
        }
    });

    var sidebarItems = []; // tous les marchés du jour (sur carte + hors zone)
    DATA.markets.forEach(function(market) {
        if (market.days.indexOf(selectedDay) === -1) return;
        var village = findVillage3D(market.name);
        if (!village) return;

        // Marqueur sur la carte 3D si coordonnées disponibles (GEO_VILLAGES ou GEO_MARCHES)
        if (geoByName[market.name]) {
            creerMarqueur(market.name, 0xe65100, "#e65100", "marche"); // déjà poussé dans marqueurs3D
        }

        // Toujours ajouter dans la liste sidebar
        var pos = geoByName[market.name] ? worldPos(market.name, 0) : null;
        var enZone = pos ? inZone(pos.x, pos.z) : false;
        sidebarItems.push({ name: market.name, time: market.time, link: village.link, onMap: !!geoByName[market.name], offZone: !enZone });
    });

    var marketInfoDiv = document.getElementById('market-info');
    if (sidebarItems.length > 0) {
        marketInfoDiv.innerHTML = '<p><strong>' + t('marketsOfDay') + '</strong></p>' +
            sidebarItems.map(function(m) {
                var offBadge = m.offZone ? ' ' + outsideBadge() : '';
                return '<div class="market-item">' +
                       '<span class="market-name">🛖 ' + m.name + offBadge + '</span>' +
                       '<div class="market-time">🕐 ' + timeText(m.time) + '</div>' +
                       '<a href="' + m.link + '" target="_blank" lang="fr">' + t('moreInfo') + '</a>' +
                       '</div>';
            }).join('');
        marketInfoDiv.style.display = 'block';
    } else {
        marketInfoDiv.innerHTML = '<p>' + t('noMarket') + '</p>';
        marketInfoDiv.style.display = 'block';
    }
}

// --- Nettoyage des couches temporaires (waypoints, marchés, routes) ---
function clearTransientLayers3D() {
    // Retire réellement waypoints et marchés précédents (scène + tableau + étiquettes DOM)
    retirerMarqueursParRole("waypoint");
    retirerMarqueursParRole("marche");
    // Masquer toutes les routes
    clearAllRoutes();
}

// --- Afficher tous les villages 3D (par défaut) ---
function showAllVillages3D() {
    marqueurs3D.forEach(function(grp) {
        if (grp.userData.role === 'village') {
            grp.visible = true;
            grp.userData.lbl.style.display = "";
        }
    });
}

// --- Liste des étapes pour la sidebar ---
function buildRouteList3D(points) {
    return points.map(function(p, i) {
        var village = null;
        for (var k = 0; k < DATA.villages.length; k++) {
            if (DATA.villages[k].name === p.name) { village = DATA.villages[k]; break; }
        }
        var d = village ? ((LANG === 'en' && village.descEn) ? village.descEn : village.desc) : '';
        var desc = d ? '<div class="step-desc">' + d + '</div>' : '';
        // Étape cliquable (vol caméra vers le village) seulement si ses coordonnées
        // geo sont connues (geoByName) ; sinon elle reste simple texte.
        var cliquable = !!geoByName[p.name];
        return '<div class="route-step' + (cliquable ? ' etape-clicable' : '') + '"' +
               (cliquable ? ' data-nom="' + p.name + '"' : '') + '>' +
               '<span class="step-num">' + (i + 1) + '</span>' +
               '<div class="step-info"><span class="step-name">' + p.name + '</span>' + desc + '</div>' +
               '</div>';
    }).join('');
}

// --- Clic sur une étape de la liste : vol caméra vers le village ---
// Délégation d'événements sur #route-info : son innerHTML est remplacé à chaque
// itinéraire sélectionné, un listener posé une seule fois sur le conteneur survit
// à tous les remplacements (pas besoin de réattacher à chaque updateRoute).
document.getElementById('route-info').addEventListener('click', function(ev) {
    var step = ev.target.closest('.etape-clicable');
    if (step) volerVersEtape(step.getAttribute('data-nom'));
});

// Vol caméra vers une étape cliquée : la caméra se place au sud de l'étape
// (~2,6 km) et ~1,4 km au-dessus, regard vers le village — même côté que la
// vue initiale de la carte. worldPos() renvoie null si coordonnées inconnues.
function volerVersEtape(nom) {
    var pos = worldPos(nom, 0);
    if (!pos) return;
    voler(new THREE.Vector3(pos.x, pos.y + 1400, pos.z + 2600), pos, 1.2);
}

// --- Chargement : jour du marché pré-sélectionné automatiquement ---
// updateMarket() n'est PAS appelé ici : T3D n'est pas encore initialisé au chargement
// des scripts. C'est demarrer() (carte3d.js) qui l'appelle après l'init de la scène 3D.
var dayMap = { 0: 'sunday', 1: 'monday', 2: 'tuesday', 3: 'wednesday', 4: 'thursday', 5: 'friday', 6: 'saturday' };
document.getElementById('marketSelect').value = dayMap[new Date().getDay()];