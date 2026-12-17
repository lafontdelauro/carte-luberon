// ============================================================
// TRADUCTIONS FR / EN de toute l'interface de la carte 3D.
// Adapté de « carte qwen\i18n.js » :
//   - errImg1/errImg2 supprimés (plus d'image plate pour le Luberon)
//   - offZone3D ajouté (badge « hors zone 3D »)
//   - 17/12/2026 : clés œnotourisme supprimées (carte plate retirée),
//     compassTip/altTip/cardWest ajoutés (HUD boussole + altitude).
// À charger AVANT data.js et avant les autres scripts.
// ============================================================

var LANG = 'fr';   // langue courante ('fr' par défaut)

var I18N = {
    fr: {
        docTitle:        'Carte 3D du Luberon',
        langLabel:       '🌐 Langue :',
        dlLabel:         '📥 Télécharger les cartes :',
        dlPlan:          '🗺️ Plan du Luberon (télécharger)',
        compassTip:      'Boussole — orientation de la vue',
        altTip:          'Altitude de la caméra',
        cardWest:        'O',
        routeLabel:      'Visite de villages - Itinéraires :',
        routeNone:       'Sélectionner un itinéraire',
        marketLabel:     'Les marchés du jour :',
        marketNone:      'Sélectionner un jour',
        day_monday:      'Lundi',      day_tuesday:   'Mardi',
        day_wednesday:   'Mercredi',   day_thursday:  'Jeudi',
        day_friday:      'Vendredi',   day_saturday:  'Samedi',
        day_sunday:      'Dimanche',
        closeTitle:       'Réduire',
        openTitle:        'Ouvrir le menu',
        marketPopup:     'Marché ',
        marketsOfDay:    'Marchés du jour :',
        offZone3D:       'hors zone 3D',
        moreInfo:        '🔍 En savoir plus',
        noMarket:        'Aucun marché ce jour.',
        ficheChargement: 'Chargement…',
        ficheErreur:     'Wikipedia est inaccessible (hors ligne ?). La fiche s\'affichera à la prochaine tentative.',
        ficheIntrouvable:'Aucun article Wikipedia trouvé pour ce nom.',
        ficheArticle:    '📖 Voir l\'article complet',
        ficheYAller:     '🚗 Y aller (itinéraire depuis l\'hôtel)',
        fichePhotos:     'Photos',
        ficheFermer:     'Fermer la fiche',
        lightboxFermer:  'Fermer (Échap)'
    },
    en: {
        docTitle:        '3D Luberon Map',
        langLabel:       '🌐 Language:',
        dlLabel:         '📥 Download the maps:',
        dlPlan:          '🗺️ Luberon map (download)',
        compassTip:      'Compass — view direction',
        altTip:          'Camera altitude',
        cardWest:        'W',
        routeLabel:      'Village visits - Routes:',
        routeNone:       'Select a route',
        marketLabel:     'Markets by day:',
        marketNone:      'Select a day',
        day_monday:      'Monday',     day_tuesday:   'Tuesday',
        day_wednesday:   'Wednesday',  day_thursday:  'Thursday',
        day_friday:      'Friday',     day_saturday:  'Saturday',
        day_sunday:      'Sunday',
        closeTitle:       'Close',
        openTitle:        'Open menu',
        marketPopup:     'Market ',
        marketsOfDay:    'Markets of the day:',
        offZone3D:       'off 3D zone',
        moreInfo:        '🔍 Learn more',
        noMarket:        'No market on this day.',
        ficheChargement: 'Loading…',
        ficheErreur:     'Wikipedia is unreachable (offline?). The card will load on the next attempt.',
        ficheIntrouvable:'No Wikipedia article found for this name.',
        ficheArticle:    '📖 Read the full article',
        ficheYAller:     '🚗 Directions from the hotel',
        fichePhotos:     'Photos',
        ficheFermer:     'Close card',
        lightboxFermer:  'Close (Esc)'
    }
};

// Heures des marchés (données en français dans data.js) → anglais
var TIME_EN = {
    'le matin (8h-13h)': 'in the morning (8am-1pm)',
    'le matin (8h-12h)': 'in the morning (8am-12pm)',
    'le matin (8h-13h) ou le soir': 'in the morning (8am-1pm) or in the evening',
    'le soir (18h en été) ou après-midi (16h30 en hiver)': 'in the evening (6pm in summer) or afternoon (4:30pm in winter)',
    'le soir (17h-20h), saisonnier juin-sept': 'in the evening (5pm-8pm), seasonal June-September',
    'le soir (17h-19h), du 01/04 au 31/10': 'in the evening (5pm-7pm), from 01/04 to 31/10'
};

// Traduction d'une clé ; repli sur le français si clé absente
function t(key) {
    var d = I18N[LANG] || I18N.fr;
    return (d && d[key]) || I18N.fr[key] || key;
}

// Heures d'un marché dans la langue courante
function timeText(fr) {
    return (LANG === 'en' && TIME_EN[fr]) ? TIME_EN[fr] : fr;
}

// --- Bascule de langue : appelée par le sélecteur de la sidebar ---
function applyLang(l) {
    LANG = l;
    document.documentElement.lang = (l === 'en') ? 'en' : 'fr';
    document.title = t('docTitle');

    // Textes statiques de index.html (attributs data-i18n*)
    var els = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
        els[i].textContent = t(els[i].getAttribute('data-i18n'));
    }
    var phs = document.querySelectorAll('[data-i18n-placeholder]');
    for (var j = 0; j < phs.length; j++) {
        phs[j].placeholder = t(phs[j].getAttribute('data-i18n-placeholder'));
    }
    var tts = document.querySelectorAll('[data-i18n-title]');
    for (var k = 0; k < tts.length; k++) {
        tts[k].title = t(tts[k].getAttribute('data-i18n-title'));
    }

    refreshLangPanels();
}

// --- Re-rend des panneaux dépendant de la langue ---
function refreshLangPanels() {
    // Panneau itinéraire (s'il est affiché)
    var routeKey = document.getElementById('routeSelect').value;
    if (routeKey && routeKey !== 'none' && typeof DATA !== 'undefined') {
        document.getElementById('route-info').innerHTML =
            '<p><strong>' + DATA.routes[routeKey].label + '</strong></p>' +
            buildRouteList3D(DATA.routes[routeKey].points);
    }

    // Marchés : re-rend complet (marqueurs + panneau) si un jour est sélectionné
    if (typeof updateMarket === 'function') {
        var day = document.getElementById('marketSelect').value;
        if (day && day !== 'none') updateMarket();
    }

    // Boussole : lettre « Ouest » en O (fr) ou W (en)
    var ouest = document.getElementById('boussole-ouest');
    if (ouest) ouest.textContent = t('cardWest');

    // Fiche village ouverte : la recharger dans la nouvelle langue
    if (typeof rafraichirFicheLangue === 'function') rafraichirFicheLangue();

    // Hauteurs des étiquettes relief : séparateur de milliers FR/EN
    if (typeof refreshReliefAlts === 'function') refreshReliefAlts();
}