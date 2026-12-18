// geo3d.js — Conversion WGS84 -> Lambert-93 -> monde 3D, gestion hors zone
var E0 = 0, N0 = 0, Rdisc = 0;

// proj4 (version minifiée) ne connaît pas le Lambert-93 par défaut :
// on enregistre la définition ici (même définition que viewer/coordonnees.js,
// validée contre pyproj dans le viewer).
if (window.proj4) {
    proj4.defs("EPSG:2154",
        "+proj=lcc +lat_1=44 +lat_2=49 +lat_0=46.5 +lon_0=3 +x_0=700000 +y_0=6600000 +ellps=GRS80 +units=m +no_defs");
}

// Coordonnées par nom (pour lookup rapide)
var geoByName = {};

function buildGeoByName() {
    Object.keys(GEO_VILLAGES).forEach(name => {
        geoByName[name] = { lat: GEO_VILLAGES[name].lat, lon: GEO_VILLAGES[name].lon, alt: GEO_VILLAGES[name].alt, isVillage: true };
    });
    // Grandes villes (lot 17/12/2026) : marqueurs permanents rôle « ville ».
    // Gardé comme GEO_RELIEFS : data-geo.js ancien (sans GEO_VILLES) ne casse pas.
    if (window.GEO_VILLES) {
        Object.keys(GEO_VILLES).forEach(name => {
            geoByName[name] = { lat: GEO_VILLES[name].lat, lon: GEO_VILLES[name].lon, alt: GEO_VILLES[name].alt, isVillage: false };
        });
    }
    Object.keys(GEO_MARCHES).forEach(name => {
        geoByName[name] = { lat: GEO_MARCHES[name].lat, lon: GEO_MARCHES[name].lon, alt: GEO_MARCHES[name].alt, isVillage: false };
    });
    Object.keys(GEO_AUTRES).forEach(name => {
        geoByName[name] = { lat: GEO_AUTRES[name].lat, lon: GEO_AUTRES[name].lon, alt: GEO_AUTRES[name].alt, isVillage: false };
    });
    // Grands reliefs (data-reliefs.js) : uniquement pour poser leurs étiquettes, pas de marqueur cliquable.
    if (window.GEO_RELIEFS) {
        Object.keys(GEO_RELIEFS).forEach(name => {
            geoByName[name] = { lat: GEO_RELIEFS[name].lat, lon: GEO_RELIEFS[name].lon, alt: GEO_RELIEFS[name].alt, isVillage: false };
        });
    }
    // Alias : les itinéraires de data.js utilisent « Hôtel », la clé geo est « Hôtel la font de lauro »
    if (geoByName["Hôtel la font de lauro"] && !geoByName["Hôtel"]) {
        geoByName["Hôtel"] = geoByName["Hôtel la font de lauro"];
    }
}

// WGS84 -> Lambert-93 (EPSG:2154)
function latlonToLambert(lat, lon) {
    var c = proj4("EPSG:4326", "EPSG:2154", [lon, lat]);
    return { E: c[0], N: c[1] };
}

// Monde 3D depuis nom
function worldPos(name, dy = 0) {
    var geo = geoByName[name];
    if (!geo) return null;
    var { E, N } = latlonToLambert(geo.lat, geo.lon);
    var T3D = window.T3D;
    if (!T3D) return null;
    return T3D.monde(E, N, geo.alt, dy);
}

// Est-ce hors zone 3D ?
function inZone(x, z) {
    var T3D = window.T3D;
    if (!T3D) return false;
    var dist = Math.sqrt(x*x + z*z);
    return dist <= T3D.Rdisc;
}

// Badge HTML hors zone
function outsideBadge() {
    return ' <span class="off-zone-badge">' + t("offZone3D") + '</span>';
}

buildGeoByName();
