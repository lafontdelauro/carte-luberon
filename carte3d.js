"use strict";
// carte3d.js — Chef d'orchestre : scène 3D, chargement du relief, interface.
// Dépend de : terrain3d.js (T3D), navigation.js (Nav), geo3d.js, marqueurs3d.js,
// itineraires3d.js, panneaux3d.js, i18n.js, data.js.

let T3D, scene, cam, rend, ctrl;
let vol = null; // vol caméra en cours

const $ = (id) => document.getElementById(id);

function setP(p, t) {
    document.querySelector("#barre div").style.width = p + "%";
    if (t) $("etat").textContent = t;
}

// ---- Chargement du height.bin avec barre de progression (fichier ~300 Mo) ----
async function chargeHaut() {
    const r = await fetch("viewer/height.bin", { cache: "no-store" });
    const total = +(r.headers.get("Content-Length") || 0);
    const reader = r.body.getReader();
    const morceaux = [];
    let got = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        morceaux.push(value);
        got += value.length;
        if (total > 0) setP(Math.round(got / total * 100), "");
    }
    const buf = new Uint8Array(got);
    let off = 0;
    for (const m of morceaux) { buf.set(m, off); off += m.length; }
    return new Uint16Array(buf.buffer);
}

// ---- Chargement du meta.json ----
async function chargeMeta() {
    const r = await fetch("viewer/meta.json", { cache: "no-store" });
    return r.json();
}

// ---- Initialisation de la scène 3D ----
async function demarrer() {
    try {
        setP(0, "Chargement du modèle 3D...");

        // Scène, caméra, renderer — AVANT T3D.init (le maillage est ajouté à cette scène)
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x9db8d8);
        scene.fog = new THREE.Fog(0x9db8d8, 9000, 45000);

        const cont = $("map"); // conteneur qui entoure le canvas 3D
        cam = new THREE.PerspectiveCamera(55, cont.clientWidth / cont.clientHeight, 0.5, 90000);
        cam.position.set(0, 11000, 21000);

        rend = new THREE.WebGLRenderer({ antialias: true });
        rend.setSize(cont.clientWidth, cont.clientHeight);
        rend.setPixelRatio(window.devicePixelRatio);
        cont.appendChild(rend.domElement);

        // Lumières
        const hemi = new THREE.HemisphereLight(0xd8e8ff, 0x3f3a28, 0.9);
        scene.add(hemi);

        const dir = new THREE.DirectionalLight(0xfff2dd, 1.05);
        dir.position.set(-10000, 14000, -8000);
        scene.add(dir);

        // Contrôles orbitaux
        ctrl = new THREE.OrbitControls(cam, rend.domElement);
        ctrl.enableDamping = true;
        ctrl.dampingFactor = 0.08;
        ctrl.maxPolarAngle = Math.PI * 0.495;
        ctrl.minDistance = 20;
        ctrl.maxDistance = 70000;
        ctrl.target.set(0, 0, 0);
        // Tactile : on garde le défaut d'OrbitControls (1 doigt = tourner,
        // 2 doigts = pincer pour zoomer + déplacer). Le déplacement se fait
        // avec les flèches à l'écran (#nav-fleches), comme au clavier.
        // Hook pour tests automatisés / console : lecture caméra + cible.
        window.__carte3d = { get cam() { return cam; }, get ctrl() { return ctrl; }, get scene() { return scene; } };

        // Charger les données de relief puis construire le maillage (T3D.init(m, h, sc))
        const [haut, meta] = await Promise.all([chargeHaut(), chargeMeta()]);
        setP(100, "");
        $("chargement").style.display = "none"; // relief chargé : on masque l'écran
        T3D = window.T3D;
        T3D.init(meta, haut, scene);

        // Navigation clavier (Nav)
        window.Nav.init(cam, ctrl);

        // Créer les marqueurs (villages, villes, hôtel)
        creerHotel();
        DATA.villages.forEach(function(v) {
            creerMarqueur(v.name, 0x1565c0, "#1565c0", "village"); // bleu, déjà poussé dans marqueurs3D
        });
        // Grandes villes (lot 17/12/2026) : marqueurs permanents violets 🏙️.
        // Le rôle « ville » n'est JAMAIS masqué par les filtres itinéraires/marchés
        // (panneaux3d.js ne cible que village/waypoint/marche) : les villes restent
        // visibles en permanence. Coordonnées dans GEO_VILLES (data-geo.js, généré).
        if (window.GEO_VILLES) {
            Object.keys(GEO_VILLES).forEach(function(nom) {
                creerMarqueur(nom, 0x6a1b9a, "#6a1b9a", "ville"); // violet, déjà poussé dans marqueurs3D
            });
        }
        // Étiquettes des 4 grands reliefs (data-reliefs.js) : label seul, toujours visible
        // (rôle « relief » jamais masqué par panneaux3d.js). Décalage y = 120 unités monde
        // (~40 m d'altitude) pour que le label flotte au-dessus du sommet.
        if (window.GEO_RELIEFS) {
            Object.keys(GEO_RELIEFS).forEach(function(nom) {
                creerEtiquetteRelief(nom, 120);
            });
        }
        // Marchés : pas de marqueurs permanents par défaut (ils apparaissent avec updateMarket)

        // Préparer l'interface
        preparerUI();

        // Mise à jour initiale des panneaux (jour du marché) — après l'init T3D
        updateMarket();

        // Boucle de rendu
        boucle();

    } catch (e) {
        console.error("Erreur au démarrage :", e);
        $("etat").textContent = "Erreur : " + e.message;
    }
}

// ---- Préparer l'interface ----
function preparerUI() {
    // Gérer le redimensionnement : le canvas suit la taille du conteneur #map
    window.addEventListener("resize", function() {
        if (!rend || !cam) return;
        const cont = $("map");
        const w = cont.clientWidth, h = cont.clientHeight;
        if (w === 0 || h === 0) return;
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
        rend.setSize(w, h);
    });

    // Mobile : un TAP court sur la carte ferme le menu de gauche.
    // (Le glisser à 1 doigt tourne la vue et ne compte pas comme tap ;
    //  uniquement sur écran étroit ≤ 768 px, comme la media query du CSS.)
    let tapDebut = null;
    rend.domElement.addEventListener("pointerdown", function(e) {
        tapDebut = { x: e.clientX, y: e.clientY, t: performance.now() };
    });
    rend.domElement.addEventListener("pointerup", function(e) {
        if (!tapDebut) return;
        const dx = e.clientX - tapDebut.x, dy = e.clientY - tapDebut.y;
        const dt = performance.now() - tapDebut.t;
        tapDebut = null;
        const mobile = window.matchMedia("(max-width: 768px)").matches;
        const sidebar = document.getElementById("sidebar");
        if (mobile && dt < 400 && Math.hypot(dx, dy) < 12 &&
            !sidebar.classList.contains("sidebar-closed")) {
            toggleSidebar();
        }
    });

    brancherFleches();
}

// ---- Flèches à l'écran (#nav-fleches) ----
// Équivalent des touches fléchées du clavier : chaque bouton « enfonce » la
// touche correspondante (événement clavier synthétique envoyé à window).
// navigation.js (window.keydown/keyup) les traite donc À L'IDENTIQUE du vrai
// clavier : maintien = déplacement continu, vitesse ∝ zoom. Aucun fork de
// navigation.js (fichier partagé avec la page rando).
function brancherFleches() {
    document.querySelectorAll("#nav-fleches button").forEach(function(btn) {
        const code = btn.getAttribute("data-code");
        function touche(type) {
            return function(e) {
                e.preventDefault();
                window.dispatchEvent(new KeyboardEvent(type, { code: code, bubbles: true }));
            };
        }
        btn.addEventListener("pointerdown", touche("keydown"));
        btn.addEventListener("pointerup", touche("keyup"));
        btn.addEventListener("pointercancel", touche("keyup"));
        btn.addEventListener("pointerleave", touche("keyup"));
        btn.addEventListener("contextmenu", function(e) { e.preventDefault(); });
    });
}

// ---- Boucle de rendu ----
function boucle() {
    requestAnimationFrame(boucle);
    
    if (!scene || !cam || !rend) return;
    
    // Vol caméra en cours
    if (vol) {
        vol.t += vol.dt;
        if (vol.t >= 1) {
            cam.position.copy(vol.fin);
            ctrl.target.copy(vol.cibleFin);
            vol = null;
        } else {
            const k = vol.t;
            cam.position.lerpVectors(vol.debut, vol.fin, k);
            ctrl.target.lerpVectors(vol.cibleDebut, vol.cibleFin, k);
        }
    }
    
    // Navigation clavier
    window.Nav.maj();
    
    // Animation hôtel (anneau pulsant)
    animateHotel();
    
    // Mise à jour des étiquettes HTML
    updateLabels(cam, rend);
    
    // Contrôles orbitaux
    ctrl.update();

    // Brouillard adapté au zoom : sans ça, quand on dézoome (HUD ~10 000 m =
    // ~30 000 unités monde à cause de l'exagération verticale), tout le sol
    // est noyé dans le bleu du brouillard (9 000 → 45 000 fixes) et le relief
    // disparaît. On repousse donc le voile au-delà du sol sous nos pieds :
    // il commence à 1,2 × distance caméra→cible, garde 36 000 unités
    // d'épaisseur (brume horizonte conservée). Zoom serré : inchangé (min 9 000).
    if (scene.fog) {
        const dist = cam.position.distanceTo(ctrl.target);
        scene.fog.near = Math.max(9000, dist * 1.2);
        scene.fog.far = scene.fog.near + 36000;
    }

    // HUD : boussole + altitude de la caméra
    majHud();

    // Rendu
    rend.render(scene, cam);
}

// ---- HUD haut-droite : boussole (orientation de la vue) + altitude caméra ----
// Convention monde T3D : x = est, z = -nord. Azimut depuis le nord = atan2(dx, -dz)
// avec (dx,dz) = direction caméra→cible. La rotation CSS du cadran est -azimut
// (rotation CSS positive = sens horaire ; quand on regarde l'est, le nord est à gauche).
// Altitude caméra réelle = h0 + y/exag (y = hauteur monde de la caméra ; le facteur
// de fondu du masque disque est ignoré volontairement pour rester fini près du bord).
let _hudAz = null, _hudAlt = null;
function majHud() {
    if (!T3D) return;
    const dx = ctrl.target.x - cam.position.x;
    const dz = ctrl.target.z - cam.position.z;
    const az = Math.round(Math.atan2(dx, -dz) * 180 / Math.PI); // 0 = nord, + = est
    if (az !== _hudAz) {
        _hudAz = az;
        document.getElementById("boussole-cadran").style.transform = "rotate(" + (-az) + "deg)";
    }
    const alt = Math.round(T3D.h0 + cam.position.y / T3D.exag);
    if (alt !== _hudAlt) {
        _hudAlt = alt;
        document.getElementById("hud-alt").textContent = alt.toLocaleString("fr-FR") + " m";
    }
}

// ---- Voler vers une position ----
function voler(posCible, cibleCible, duree = 1.0) {
    vol = {
        debut: cam.position.clone(),
        fin: posCible.clone(),
        cibleDebut: ctrl.target.clone(),
        cibleFin: cibleCible.clone(),
        t: 0,
        dt: 1 / (duree * 60)
    };
}

// ---- toggleSidebar ----
function toggleSidebar() {
    var sidebar = document.getElementById('sidebar');
    var openBtn = document.getElementById('sidebar-open-btn');
    if (sidebar.classList.contains('sidebar-closed')) {
        sidebar.classList.remove('sidebar-closed');
        openBtn.style.display = 'none';
    } else {
        sidebar.classList.add('sidebar-closed');
        openBtn.style.display = 'flex';
    }
}

// ---- Démarrage ----
if (window.innerWidth < 768) {
    // Mobile : sidebar fermée au départ
    document.addEventListener("DOMContentLoaded", function() {
        toggleSidebar();
        demarrer();
    });
} else {
    document.addEventListener("DOMContentLoaded", demarrer);
}