// ============================================================
// FICHE VILLAGE — clic sur un nom de village affiché sur la carte 3D.
// Ouvre une petite carte façon Google Maps (photo + résumé + galerie)
// alimentée par l'API gratuite de Wikipedia : aucune clé, aucune donnée
// téléchargée. Le clic ouvre aussi la fiche ET vole la caméra vers le
// village. La fiche contient un bouton « Y aller » (itinéraire Google
// Maps depuis l'hôtel) et une galerie de photos de l'article.
//
// Fonctionnement :
//   1. clic sur une étiquette .lbl3d.lbl-cliquable (villages uniquement ;
//      la classe + data-nom sont ajoutés par marqueurs3d.js) ;
//   2. résumé via https://{lang}.wikipedia.org/api/rest_v1/page/summary/{titre}
//      (lang = fr ou en, selon le sélecteur de langue de la carte) ;
//   3. si le titre n'existe pas (404) ou est une page d'homonymie
//      (ex. « Saint-Didier ») → recherche « {nom} Vaucluse » → premier
//      résultat → son résumé (le suffixe « Vaucluse » évite les homonymes
//      hors du département ; la carte ne couvre que le Vaucluse) ;
//   4. résultat mis en cache (clé « langue|nom ») : rouvrir une fiche déjà
//      vue ne re-sollicite pas l'API ;
//   5. galerie : generator=images + imageinfo, filtrée côté client (JPEG,
//      >= 400x300 px) → 4 vignettes ; clic = lightbox plein écran (fermée
//      par la croix, un clic sur le fond ou Échap) ; cachée silencieusement
//      si aucune photo.
// ============================================================

var ficheCache = {};     // clé « langue|nom » → promesse de données Wikipedia
var ficheSeq = 0;        // anti-course : seul le dernier clic compte
var ficheOuverte = null; // nom du village affiché dans la carte (null = fermé)

// Base de l'API Wikipedia, dans la langue courante de la carte.
function wikiApiBase() {
    return "https://" + LANG + ".wikipedia.org";
}

// Résumé d'un article (REST summary). Lève une erreur si le titre n'existe pas.
async function wikiResume(titre) {
    var reponse = await fetch(wikiApiBase() + "/api/rest_v1/page/summary/" + encodeURIComponent(titre));
    if (!reponse.ok) throw new Error("http-" + reponse.status);
    return reponse.json();
}

// Recherche Wikipedia : premier titre trouvé, ou null si aucun résultat.
async function wikiChercherTitre(requete) {
    var url = wikiApiBase() + "/w/api.php?action=query&list=search&srsearch=" +
              encodeURIComponent(requete) + "&format=json&origin=*";
    var reponse = await fetch(url);
    if (!reponse.ok) throw new Error("http-" + reponse.status);
    var donnees = await reponse.json();
    var resultats = (donnees.query && donnees.query.search) || [];
    return resultats.length ? resultats[0].title : null;
}

// Orchestration : résumé direct ; repli recherche si titre inexistant (404)
// ou page d'homonymie. Lève une erreur (« introuvable » ou réseau) sinon.
async function wikiObtenirFiche(nom) {
    try {
        var j = await wikiResume(nom);
        if (j.type !== "disambiguation") return j;
        // Page d'homonymie (ex. « Saint-Didier ») : on cherche la bonne variante.
    } catch (e) { /* titre inexistant (404) ou hors ligne : on tente le repli */ }
    var titre = await wikiChercherTitre(nom + " Vaucluse");
    if (titre) return await wikiResume(titre);
    throw new Error("introuvable");
}

// Données d'une fiche, avec cache + déduplication des clics rapides.
// Une erreur n'est jamais mise en cache : le clic suivant retentera.
function ficheDonnees(nom) {
    var cle = LANG + "|" + nom;
    if (!ficheCache[cle]) {
        var promesse = wikiObtenirFiche(nom);
        promesse.catch(function() { delete ficheCache[cle]; });
        ficheCache[cle] = promesse;
    }
    return ficheCache[cle];
}

// Échappement HTML des textes Wikipedia (titre, résumé, description).
function echapperHtml(s) {
    return String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Carte de fiche : le DOM n'est créé qu'une fois, puis réutilisé.
function assurerCarteFiche() {
    if (document.getElementById("fiche")) return;
    var carte = document.createElement("div");
    carte.id = "fiche";
    carte.className = "fiche-carte";
    carte.style.display = "none";
    carte.innerHTML =
        '<button id="fiche-fermer" type="button" title="' + echapperHtml(t("ficheFermer")) + '">✕</button>' +
        '<div id="fiche-corps"></div>';
    document.getElementById("map").appendChild(carte);
    document.getElementById("fiche-fermer").addEventListener("click", fermerFiche);
}

// Remplace le contenu de la fiche (corps défilant).
function corpsFiche(html) {
    document.getElementById("fiche-corps").innerHTML = html;
}

// Ouvre (ou remplace) la fiche d'un village. Point d'entrée : clic étiquette.
function ouvrirFiche(nom) {
    if (!nom) return;
    ficheOuverte = nom;
    var monSeq = ++ficheSeq; // identifiant de cette ouverture
    assurerCarteFiche();
    var carte = document.getElementById("fiche");
    carte.style.display = "";
    corpsFiche('<p class="fiche-etat">' + echapperHtml(t("ficheChargement")) + "</p>");
    ficheDonnees(nom).then(function(j) {
        if (monSeq !== ficheSeq) return; // un clic plus récent a pris le relais
        afficherFiche(j, nom);
    }).catch(function(e) {
        if (monSeq !== ficheSeq) return;
        afficherErreurFiche(e);
    });
}

// Lien Google Maps « Y aller » : itinéraire à la volée depuis l'hôtel vers le
// village cliqué, sans clé API (simple URL google.com/maps/dir). Chaîne vide si
// les coordonnées de l'hôtel ou du village sont inconnues.
function lienYAller(nom) {
    var hotel = geoByName["Hôtel la font de lauro"];
    var dest = geoByName[nom];
    if (!hotel || !dest) return "";
    var url = "https://www.google.com/maps/dir/?api=1&origin=" +
              hotel.lat + "," + hotel.lon + "&destination=" + dest.lat + "," + dest.lon;
    return '<a class="fiche-yaller" href="' + echapperHtml(url) +
           '" target="_blank" rel="noopener">' + echapperHtml(t("ficheYAller")) + "</a>";
}

// --- Galerie de photos de l'article Wikipedia ---
// generator=images renvoie les images utilisées dans l'article (photos + icônes
// SVG + cartes). Filtrage client-side : JPEG seulement, au moins 400x300 px →
// on ne garde que de vraies photos. Vignettes 330 px (limelle API acceptée),
// clic = image pleine taille dans un onglet.
var galerieCache = {};    // clé « langue|titre wiki » → promesse de photos

function wikiGaleriePhotos(titre) {
    var cle = LANG + "|" + titre;
    if (galerieCache[cle]) return galerieCache[cle];
    var url = wikiApiBase() + "/w/api.php?action=query&generator=images&titles=" +
              encodeURIComponent(titre) + "&gimlimit=50&prop=imageinfo" +
              "&iiprop=url|size|mime&iiurlwidth=330&format=json&origin=*";
    var promesse = fetch(url).then(function(r) {
        if (!r.ok) throw new Error("http-" + r.status);
        return r.json();
    }).then(function(d) {
        var pages = (d.query && d.query.pages) || {};
        var photos = [];
        Object.keys(pages).forEach(function(k) {
            var p = pages[k];
            var ii = (p.imageinfo && p.imageinfo[0]) || null;
            if (!ii) return;
            if (ii.mime !== "image/jpeg") return;                      // icônes SVG/PNG exclues
            if ((ii.width || 0) < 400 || (ii.height || 0) < 300) return; // trop petites exclues
            if (!ii.thumburl) return;
            photos.push({ thumb: ii.thumburl, pleine: ii.url, titre: p.title || "" });
        });
        return photos.slice(0, 4);
    });
    promesse.catch(function() { delete galerieCache[cle]; }); // erreur jamais mise en cache
    galerieCache[cle] = promesse;
    return promesse;
}

// Remplit le bloc galerie de la fiche ouverte. Silencieux en cas d'échec :
// la fiche reste utilisable sans photos. Anti-course via ficheSeq.
// Clic sur une vignette → lightbox plein écran (ouvrirLightbox).
function chargerGalerie(titre) {
    var monSeq = ficheSeq;
    wikiGaleriePhotos(titre).then(function(photos) {
        if (monSeq !== ficheSeq) return;
        var bloc = document.getElementById("fiche-galerie");
        if (!bloc) return;
        if (!photos.length) { bloc.style.display = "none"; return; }
        bloc.innerHTML =
            '<div class="fiche-galerie-titre">' + echapperHtml(t("fichePhotos")) + "</div>" +
            photos.map(function(ph) {
                var legende = echapperHtml(String(ph.titre).replace(/^Fichier:\s*/, ""));
                return '<button type="button" class="fiche-galerie-vignette" title="' + legende +
                       '" data-pleine="' + echapperHtml(ph.pleine) + '" data-legende="' + legende + '">' +
                       '<img src="' + echapperHtml(ph.thumb) + '" alt="" ' +
                       'referrerpolicy="no-referrer" loading="lazy"></button>';
            }).join("");
        bloc.style.display = "";
    }).catch(function() { /* galerie indisponible : la fiche vit sans elle */ });
}

// ---- Lightbox : image de galerie en plein écran (au lieu d'un nouvel onglet) ----
// Fermée par : la croix ✕, un clic sur le fond, ou la touche Échap.
function ouvrirLightbox(src, legende) {
    fermerLightbox(); // une seule à la fois
    var ov = document.createElement("div");
    ov.id = "lightbox3d";
    ov.className = "lightbox3d";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", legende || t("lightboxFermer"));
    var croix = document.createElement("button");
    croix.type = "button";
    croix.className = "lightbox3d-croix";
    croix.textContent = "✕";
    croix.title = t("lightboxFermer");
    croix.setAttribute("aria-label", t("lightboxFermer"));
    croix.addEventListener("click", fermerLightbox);
    var img = document.createElement("img");
    img.className = "lightbox3d-img";
    img.src = src;
    img.alt = legende || "";
    img.referrerPolicy = "no-referrer";
    ov.appendChild(croix);
    ov.appendChild(img);
    if (legende) {
        var leg = document.createElement("div");
        leg.className = "lightbox3d-legende";
        leg.textContent = legende;
        ov.appendChild(leg);
    }
    // Clic sur le fond (pas sur l'image ni la croix) → fermeture
    ov.addEventListener("click", function(ev) { if (ev.target === ov) fermerLightbox(); });
    document.body.appendChild(ov);
    document.addEventListener("keydown", ecarteEchapLightbox);
}

function fermerLightbox() {
    var ov = document.getElementById("lightbox3d");
    if (ov) ov.remove();
    document.removeEventListener("keydown", ecarteEchapLightbox);
}

function ecarteEchapLightbox(ev) {
    if (ev.key === "Escape") fermerLightbox();
}

// Rendu d'une fiche réussie : photo (vignette 330 px), titre, sous-titre,
// résumé, bouton « Y aller », galerie, lien vers l'article complet.
function afficherFiche(j, nom) {
    var photo = (j.thumbnail && j.thumbnail.source)
        ? '<img class="fiche-photo" src="' + echapperHtml(j.thumbnail.source) + '" alt="" referrerpolicy="no-referrer">'
        : "";
    var sous = j.description
        ? '<div class="fiche-soustitre">' + echapperHtml(j.description) + "</div>" : "";
    var resume = j.extract
        ? "<p>" + echapperHtml(j.extract) + "</p>" : "";
    var page = (j.content_urls && j.content_urls.desktop && j.content_urls.desktop.page);
    var lien = page
        ? '<a class="fiche-lien" href="' + echapperHtml(page) + '" target="_blank" rel="noopener">' +
          echapperHtml(t("ficheArticle")) + "</a>" : "";
    corpsFiche(photo + "<h3>" + echapperHtml(j.title) + "</h3>" + sous + resume +
               lienYAller(nom) +
               '<div class="fiche-galerie-bloc" id="fiche-galerie" style="display:none"></div>' + lien);
    chargerGalerie(j.title);
}

// Rendu d'un échec : message clair selon la cause (réseau vs introuvable).
function afficherErreurFiche(e) {
    var msg = (e && e.message === "introuvable") ? t("ficheIntrouvable") : t("ficheErreur");
    corpsFiche('<p class="fiche-etat fiche-erreur">' + echapperHtml(msg) + "</p>");
}

// Ferme la fiche et invalide toute requête en cours.
function fermerFiche() {
    ficheSeq++;
    ficheOuverte = null;
    var carte = document.getElementById("fiche");
    if (carte) carte.style.display = "none";
}

// Changement de langue carte : si une fiche est ouverte, on la recharge
// dans la nouvelle langue (le cache est clé par langue).
function rafraichirFicheLangue() {
    if (ficheOuverte) ouvrirFiche(ficheOuverte);
}

// Délégation d'événements : un seul écouteur sur #map (les étiquettes sont
// recréées/masquées par marqueurs3d.js et panneaux3d.js ; l'écouteur survit).
// Clic sur une étiquette village/marché : ouvre la fiche + vole la caméra vers
// le village (volerVersEtape de panneaux3d.js ; no-op si coordonnées inconnues).
// Clic sur une vignette de galerie : lightbox plein écran (ouvrirLightbox).
document.getElementById("map").addEventListener("click", function(ev) {
    var vignette = ev.target.closest ? ev.target.closest(".fiche-galerie-vignette") : null;
    if (vignette) {
        ouvrirLightbox(vignette.getAttribute("data-pleine"), vignette.getAttribute("data-legende"));
        return;
    }
    var lbl = ev.target.closest ? ev.target.closest(".lbl3d.lbl-cliquable") : null;
    if (!lbl) return;
    var nom = lbl.getAttribute("data-nom");
    ouvrirFiche(nom);
    if (typeof volerVersEtape === "function") volerVersEtape(nom);
});