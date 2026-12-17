// ============================================================
// GRANDS RELIEFS — étiquettes posées au-dessus du relief 3D.
// Écrit à la main le 2026-12-17 (à la différence de data-geo.js qui est généré).
// Ancrages figés par scan d'altitudes open-meteo + vérification reverse-geocoding Nominatim :
//   - Mont Ventoux       : vrai sommet (44.1740/5.2784, 1899 m) — 31,7 km de l'hôtel, DANS le disque 34 km.
//   - Le Luberon         : crête ouest du massif (43.80/5.21, 669 m, commune Ménerbes), juste au sud
//                          des villages perchés Robion/Oppède/Ménerbes/Lacoste/Bonnieux (déplacé ici le 17/12).
//   - Monts de Vaucluse  : hauteurs juste au nord de l'hôtel (43.95/5.15, 653 m, commune Saumane-de-Vaucluse).
//   - Les Alpilles       : point haut de la chaîne dans le disque (43.76/4.86, 377 m, entre Saint-Rémy et Les Baux).
// Format identique à data-geo.js : { lat, lon, alt } en WGS84 (alt en mètres, source open-meteo).
// ============================================================

var GEO_RELIEFS = {
    "Mont Ventoux":      { lat: 44.1740, lon: 5.2784, alt: 1899.0 },
    "Le Luberon":        { lat: 43.8000, lon: 5.2100, alt: 669.0 },
    "Monts de Vaucluse": { lat: 43.9500, lon: 5.1500, alt: 653.0 },
    "Les Alpilles":      { lat: 43.7600, lon: 4.8600, alt: 377.0 },
};