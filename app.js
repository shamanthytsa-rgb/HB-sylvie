/* ==========================================================================
   Boîte à souvenirs — logique du site.
   Rien à modifier ici : tout le contenu se règle dans amis.js.

   Astuces de test (à ajouter à l'adresse) :
     ?reset  → efface la progression enregistrée dans ce navigateur
     ?tout   → aperçu en mode « tout débloqué » sans toucher à amis.js
     ?zones  → affiche les zones cliquables de l'accueil (pour les régler)
   ========================================================================== */
(function () {
  'use strict';

  const C = (typeof CONFIG !== 'undefined') ? CONFIG : {};
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const normaliser = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]/g, '');

  /* ---------------- Sauvegarde (navigateur) ---------------- */
  const CLE = 'boite-a-souvenirs-' + normaliser(C.prenom || 'sylvie') + '-v1';
  const params = new URLSearchParams(location.search);
  if (params.has('reset')) {
    try { localStorage.removeItem(CLE); } catch (e) { /* stockage indisponible */ }
    history.replaceState(null, '', location.pathname + location.hash);
  }
  const TOUT = C.toutDebloque === true || params.has('tout');
  if (params.has('zones')) document.documentElement.classList.add('voir-zones');

  function charger() {
    try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; }
  }
  const etat = Object.assign({ amis: {}, portes: {}, musique: true, surpriseVue: false }, charger());
  if (!etat.portes) etat.portes = {};
  function sauver() {
    try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (e) { /* stockage indisponible */ }
  }

  /* ---------------- Données ---------------- */
  const MAX = C.essais || 3;
  // prenoms: ["Jérémie", "Julien"] → carte à plusieurs personnes (affichée « Jérémie et Julien »)
  const nomsDe = (a) => (a.prenoms || []).map((n) => [].concat(n));
  const prepGroupe = (g) => Object.assign({}, g, {
    amis: (g.amis || []).map((a, i) => {
      const prenom = a.prenom || nomsDe(a).map((n) => n[0]).join(' et ');
      return Object.assign({}, a, { prenom, id: a.id || g.id + '-' + (normaliser(prenom) || i) });
    }),
  });

  // Bonne réponse ? Pour plusieurs personnes : chaque prénom doit apparaître, peu importe l'ordre.
  function bonneReponse(a, saisie) {
    const rep = normaliser(saisie);
    if (a.prenoms) {
      const mots = String(saisie).split(/[\s,&+\/]+|\bet\b|\band\b/i).map(normaliser).filter(Boolean);
      return nomsDe(a).every((alternatives) =>
        alternatives.some((n) => mots.includes(normaliser(n)) || rep.includes(normaliser(n))));
    }
    return [a.prenom].concat(a.variantes || []).map(normaliser).includes(rep);
  }
  const groupes = (C.groupes || []).map(prepGroupe);
  const portes = (C.portesSecretes || (C.porteSecrete ? [C.porteSecrete] : [])).map((p, i) =>
    prepGroupe(Object.assign({ nom: 'Porte secrète' }, p, { id: p.id || 'porte' + (i + 1), porte: true })));
  const tousGroupes = groupes.concat(portes);
  const tousAmis = tousGroupes.flatMap((g) => g.amis);
  const amisSurprise = tousGroupes
    .filter((g) => !(g.porte && g.compteDansSurprise === false))
    .flatMap((g) => g.amis);
  const accueil = C.accueil || {};
  const playlist = C.playlist || {};
  const surprise = C.surprise || {};

  const PAGES = [
    { id: 'accueil', musique: accueil.musique, debutMusique: accueil.debutMusique },
    ...tousGroupes.map((g) => ({ id: g.id, nom: g.nom, musique: g.musique, debutMusique: g.debutMusique, boucle: !!g.boucle, fond: g.fond, couleur: g.couleur || '#3d6fd6', groupe: g })),
    { id: 'playlist', nom: 'Notre playlist', musique: playlist.musique, debutMusique: playlist.debutMusique, fond: playlist.fond, couleur: playlist.couleur || '#e0569b' },
    { id: 'surprise', nom: 'Surprise finale', musique: surprise.musique, debutMusique: surprise.debutMusique, fond: surprise.fond, couleur: surprise.couleur || '#d4a017' },
  ];
  const page = (id) => PAGES.find((o) => o.id === id);

  // Les cartes ne sont pas mémorisées : elles redeviennent des « ? » dès qu'elle
  // quitte l'onglet (ou la porte secrète) et à chaque rechargement du site.
  const etatSession = {};
  const memoire = () => etatSession;
  function majCarte(a, valeur) {
    memoire(a)[a.id] = valeur;
    // On retient quand même qu'elle a vu cette vidéo, pour débloquer la surprise finale.
    if (valeur.statut !== 'mystere') { etat.vus = etat.vus || {}; etat.vus[a.id] = true; }
    sauver();
  }
  if (!etat.vus) etat.vus = {};

  function statut(a) {
    if (TOUT) return 'ouvert';
    const s = memoire(a)[a.id];
    return (s && s.statut) || 'mystere';
  }
  const estOuvert = (a) => statut(a) !== 'mystere';
  const essaisUtilises = (a) => (memoire(a)[a.id] || {}).essais || 0;
  const dejaVu = (a) => estOuvert(a) || !!etat.vus[a.id];
  const surpriseDebloquee = () => TOUT || (amisSurprise.length > 0 && amisSurprise.every(dejaVu));
  // Une porte secrète n'est ouverte que tant qu'elle reste dessus :
  // dès qu'elle en sort (Retour, autre onglet, rechargement), le mot de passe est redemandé.
  const portesOuvertes = new Set();
  const porteOuverte = (p) => TOUT || portesOuvertes.has(p.id);

  /* ---------------- Éléments ---------------- */
  const elEntree = $('#entree');
  const elApp = $('#app');
  const elContenu = $('#contenu');
  const elFond = $('#fond');
  const elModale = $('#modale');
  const elModaleContenu = $('#modale-contenu');
  const btnRetour = $('#btn-retour');

  /* ---------------- Musique ---------------- */
  let courant = 'accueil';
  let piste = null;
  let suspendu = false; // vrai quand une vidéo ou un son de la playlist joue
  let termine = false;  // vrai quand la musique de la page est allée jusqu'au bout

  // Un lecteur par musique, préchargé dès l'ouverture du site
  // pour que le son parte instantanément au clic sur un onglet.
  const lecteursMusique = {};
  function lecteurMusique(src) {
    if (!lecteursMusique[src]) {
      const a = new Audio();
      a.preload = 'auto';
      a.src = src;
      a.addEventListener('ended', () => { if (src === piste) termine = true; });
      lecteursMusique[src] = a;
    }
    return lecteursMusique[src];
  }
  PAGES.forEach((o) => { if (o.musique) lecteurMusique(o.musique).load(); });

  // Au clic sur le bouton d'entrée : on « déverrouille » chaque lecteur en silence
  // (nécessaire sur iPhone pour pouvoir lancer le son plus tard sans délai).
  function deverrouillerMusiques() {
    Object.values(lecteursMusique).forEach((a) => {
      a.muted = true;
      const p = a.play();
      const fin = () => { a.pause(); a.muted = false; majMusique(); };
      if (p && p.then) p.then(fin).catch(() => { a.muted = false; });
      else fin();
    });
  }

  function majMusique() {
    // Une musique par page, jouée une seule fois (pas de boucle).
    const o = page(courant) || {};
    const src = o.musique || '';
    // (Plus de bouton pour couper la musique : elle joue toujours.)
    const doitJouer = !suspendu && !termine && !!src;
    Object.keys(lecteursMusique).forEach((s) => {
      if (s !== src || !doitJouer) lecteursMusique[s].pause();
    });
    if (!doitJouer) return;
    const a = lecteurMusique(src);
    if (a.muted) return; // encore en cours de déverrouillage : majMusique sera rappelée
    if (src !== piste) { a.currentTime = Number(o.debutMusique) || 0; piste = src; }
    a.loop = !!o.boucle;
    a.volume = typeof C.volumeMusique === 'number' ? C.volumeMusique : 0.35;
    a.play().catch(() => {});
  }
  function suspendre(oui) {
    // Musique en boucle : elle s'arrête pour de bon dès qu'une vidéo démarre.
    if (oui && (page(courant) || {}).boucle) termine = true;
    suspendu = oui; majMusique();
  }

  /* ---------------- Lecteur vidéo ---------------- */
  function lecteur(src, autoplay) {
    if (!src) return '<div class="video-vide"><p>La vidéo arrive bientôt…</p></div>';
    const yt = src.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
    if (yt) {
      return '<div class="video-cadre"><iframe src="https://www.youtube-nocookie.com/embed/' + yt[1] +
        '?rel=0&playsinline=1' + (autoplay ? '&autoplay=1' : '') +
        '" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen title="Vidéo"></iframe></div>';
    }
    const drive = src.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/);
    if (drive) {
      return '<div class="video-cadre"><iframe src="https://drive.google.com/file/d/' + drive[1] +
        '/preview" allow="autoplay; fullscreen" allowfullscreen title="Vidéo"></iframe></div>';
    }
    return '<video class="video" src="' + esc(src) + '" controls playsinline' + (autoplay ? ' autoplay' : '') + '></video>';
  }
  function brancherVideos(racine) {
    racine.querySelectorAll('video').forEach((v) => {
      v.addEventListener('play', () => suspendre(true));
      v.addEventListener('pause', () => suspendre(false));
      v.addEventListener('ended', () => suspendre(false));
    });
  }

  /* ---------------- Fonds ---------------- */
  function viderFond() {
    elFond.innerHTML = '';
    elFond.classList.remove('avec-images', 'image-unique');
    elFond.style.backgroundImage = '';
    elFond.style.removeProperty('--image');
  }
  // fond: "image.jpg"  → une seule image en plein écran (vision board déjà monté)
  // fond: ["a.jpg", …] → collage de photos généré par le site
  function majFond(o) {
    document.body.style.setProperty('--accent', o.couleur || '#ff6b57');
    viderFond();
    if (typeof o.fond === 'string' && o.fond) {
      elFond.classList.add('image-unique');
      elFond.style.setProperty('--image', 'url("' + encodeURI(o.fond) + '")');
      return;
    }
    const imgs = (o.fond || []).filter(Boolean);
    if (!imgs.length) return;
    const liste = [];
    while (liste.length < 14) liste.push(...imgs);
    elFond.classList.add('avec-images');
    elFond.innerHTML = liste.map((src, i) => {
      const rot = ((i * 37) % 11) - 5;
      const grand = i % 5 === 0 ? ' grand' : '';
      return '<figure class="photo' + grand + '" style="--r:' + rot + 'deg"><img src="' + esc(src) + '" alt="" loading="lazy"></figure>';
    }).join('');
  }

  /* ---------------- Navigation ---------------- */
  function afficher(garderScroll) {
    let o = page(location.hash.slice(1)) || PAGES[0];
    if (o.groupe && o.groupe.porte && !porteOuverte(o.groupe)) o = PAGES[0];
    // Dès qu'elle quitte une porte secrète, celle-ci se referme : mot de passe à retaper.
    // Ses cartes repassent en « ? » et ses essais repartent de zéro.
    portesOuvertes.forEach((id) => {
      if (id === o.id) return;
      portesOuvertes.delete(id);
      const p = portes.find((x) => x.id === id);
      if (p) p.amis.forEach((a) => { delete etatSession[a.id]; });
    });
    if (o.id !== courant) {
      // Nouvelle page : musique et photos repartent du début…
      termine = false; piste = null;
      // Les cartes d'un onglet redeviennent des « ? » dès qu'elle le quitte
      // (sauf pour passer par un cadeau secret de cet onglet et en revenir).
      groupes.forEach((g) => {
        const garde = o.id === g.id || (o.groupe && o.groupe.porte && o.groupe.onglet === g.id);
        if (!garde) g.amis.forEach((a) => { delete etatSession[a.id]; });
      });
      // …sauf quand elle ressort d'une porte secrète vers l'onglet du cadeau (pas besoin de revoir ses photos).
      const portePrecedente = portes.find((p) => p.id === courant);
      if (!(portePrecedente && portePrecedente.onglet === o.id)) { photosFinies[o.id] = false; photoIndex = 0; }
    }
    courant = o.id;
    suspendu = false;
    const estAccueil = o.id === 'accueil';
    document.body.classList.toggle('mode-accueil', estAccueil);
    document.body.classList.remove('cadeau-a-gauche');
    btnRetour.hidden = estAccueil;
    // Depuis une porte secrète, « Retour » ramène à l'onglet de son cadeau.
    btnRetour.setAttribute('href', o.groupe && o.groupe.porte ? '#' + (o.groupe.onglet || 'accueil') : '#accueil');
    if (estAccueil) { viderFond(); renderAccueil(); }
    else {
      majFond(o);
      if (o.id === 'playlist') renderPlaylist();
      else if (o.id === 'surprise') renderSurprise();
      else renderGroupe(o.groupe);
    }
    if (!garderScroll) window.scrollTo(0, 0);
    majMusique();
  }
  window.addEventListener('hashchange', () => { fermerModale(true); afficher(); });

  /* ---------------- Accueil : l'image + ses zones cliquables ---------------- */
  function renderAccueil() {
    const sd = surpriseDebloquee();
    const zones = (accueil.zones || []).map((z, i) => {
      const style = ' style="left:' + z.x + '%;top:' + z.y + '%;width:' + z.largeur + '%;height:' + z.hauteur + '%;--d:' + (i * 0.7).toFixed(1) + 's"';
      if (z.choix) {
        return '<button class="zone" type="button" data-zone="' + i + '" aria-label="Choisir un onglet"' + style + '></button>';
      }
      const versSurprise = z.vers === 'surprise';
      const p = page(z.vers);
      const etatSurprise = versSurprise ? (sd ? ' surprise-prete' : ' surprise-fermee') : '';
      return '<a class="zone' + etatSurprise + '" href="#' + esc(z.vers) + '" aria-label="' + esc((p && p.nom) || z.vers) + '"' + style + '></a>';
    }).join('');

    elContenu.innerHTML =
      '<section class="accueil" style="--image:url(&quot;' + esc(encodeURI(accueil.fond || '')) + '&quot;)">' +
        '<div class="scene">' +
          (accueil.fond ? '<img class="scene-image" src="' + esc(accueil.fond) + '" alt="Joyeux anniversaire">' : '') +
          zones +
        '</div>' +
        (accueil.message ? '<p class="mot-accueil">' + esc(accueil.message) + '</p>' : '') +
      '</section>';
  }

  /* ---------------- Onglet d'un groupe ---------------- */
  function boutonCadeau(p, i) {
    return '<button class="cadeau-secret ' + (p.position === 'gauche' ? 'gauche' : 'droite') + ' v' + ((i % 2) + 1) +
      (porteOuverte(p) ? ' ouvert' : '') + '" type="button" data-porte="' + esc(p.id) + '" aria-label="Cadeau secret">' +
      '<span class="cadeau-boite"><span class="cadeau-couvercle"></span><span class="noeud"></span></span></button>';
  }

  /* ---------------- Photos en premier (diaporama), puis les cartes ---------------- */
  const photosFinies = {};
  let photoIndex = 0;

  function renderDiaporama(g, cadeaux) {
    const photos = g.photos.filter(Boolean);
    photos.forEach((src) => { const im = new Image(); im.src = src; }); // préchargement
    if (photoIndex >= photos.length) photoIndex = 0;
    elContenu.innerHTML =
      '<section class="page-cartes page-photos" aria-label="Photos"' +
        (g.decalagePhotos ? ' style="--decalage:' + Number(g.decalagePhotos) + 'dvh"' : '') + '>' +
        '<div class="diaporama">' +
          '<button class="diapo-fleche prec" type="button" aria-label="Photo précédente"></button>' +
          '<figure class="diapo-cadre"><img class="diapo-photo" src="' + esc(photos[photoIndex]) + '" alt=""></figure>' +
          '<button class="diapo-fleche suiv" type="button" aria-label="Photo suivante"></button>' +
        '</div>' +
        '<button class="diapo-passer" type="button">Passer</button>' +
      '</section>' + (cadeaux || '');

    const img = $('.diapo-photo', elContenu);
    const prec = $('.diapo-fleche.prec', elContenu);
    function montrer(i) {
      photoIndex = i;
      prec.hidden = i === 0;
      img.classList.remove('apparait');
      void img.offsetWidth;
      img.src = photos[i];
      img.classList.add('apparait');
    }
    function finir() { photosFinies[g.id] = true; photoIndex = 0; renderGroupe(g); }
    const suivante = () => (photoIndex < photos.length - 1 ? montrer(photoIndex + 1) : finir());
    const precedente = () => { if (photoIndex > 0) montrer(photoIndex - 1); };

    prec.hidden = photoIndex === 0;
    prec.addEventListener('click', precedente);
    $('.diapo-fleche.suiv', elContenu).addEventListener('click', suivante);
    img.addEventListener('click', suivante);
    $('.diapo-passer', elContenu).addEventListener('click', finir);

    // Glisser du doigt sur téléphone
    let x0 = null;
    const cadre = $('.diapo-cadre', elContenu);
    cadre.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    cadre.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (dx < -40) suivante(); else if (dx > 40) precedente();
    });
    diapoClavier = (e) => {
      if (!elModale.hidden || !document.contains(img)) return;
      if (e.key === 'ArrowRight') suivante();
      else if (e.key === 'ArrowLeft') precedente();
    };
  }
  let diapoClavier = null;
  document.addEventListener('keydown', (e) => { if (diapoClavier) diapoClavier(e); });

  function renderGroupe(g) {
    // D'abord les photos ; les cartes et les cadeaux secrets apparaissent ensuite.
    if ((g.photos || []).filter(Boolean).length && !photosFinies[g.id]) {
      document.body.classList.remove('cadeau-a-gauche');
      renderDiaporama(g);
      return;
    }
    const ici = portes.filter((p) => p.onglet === g.id);
    const cadeaux = ici.map(boutonCadeau).join('');
    document.body.classList.toggle('cadeau-a-gauche', ici.some((p) => p.position === 'gauche'));

    // Page avec une seule vidéo (pas de cartes) : une photo + bouton ▶
    if (!g.amis.length && 'video' in g) {
      elContenu.innerHTML =
        '<section class="page-cartes" aria-label="' + esc(g.nom) + '">' +
          '<div class="affiche-video" role="button" tabindex="0" aria-label="Lancer la vidéo">' +
            (g.photo ? '<img src="' + esc(g.photo) + '" alt="">'
              : g.video && !/youtu|drive\.google/.test(g.video)
                ? '<video src="' + esc(g.video) + '#t=0.5" preload="metadata" muted playsinline tabindex="-1"></video>' : '') +
            '<span class="btn-play" aria-hidden="true"></span>' +
          '</div>' +
        '</section>' + cadeaux;
      return;
    }

    // Pas encore de cartes : bandeau de cinéma « Coming soon »
    if (!g.amis.length && g.bientot) {
      elContenu.innerHTML =
        '<section class="page-cartes" aria-label="' + esc(g.nom) + '">' +
          '<div class="bandeau-cinema"><span class="bandeau-texte">' + esc(g.bientot) + '</span></div>' +
        '</section>' + cadeaux;
      return;
    }

    const cartes = g.amis.map((a) => {
      if (!estOuvert(a)) {
        return '<button class="carte mystere" type="button" data-ami="' + esc(a.id) + '" aria-label="Carte mystère">' +
          '<span class="carte-point">?</span></button>';
      }
      return '<button class="carte ouverte" type="button" data-ami="' + esc(a.id) + '">' +
        '<span class="carte-prenom">' + esc(a.prenom) + '</span></button>';
    }).join('');

    elContenu.innerHTML =
      '<section class="page-cartes" aria-label="' + esc(g.nom) + '">' +
        '<div class="grille-cartes">' + cartes + '</div>' +
      '</section>' + cadeaux;
  }

  function lancerAffiche(affiche) {
    const g = (page(courant) || {}).groupe;
    if (!g || affiche.classList.contains('en-lecture')) return;
    affiche.classList.add('en-lecture');
    affiche.removeAttribute('role');
    affiche.removeAttribute('tabindex');
    affiche.innerHTML = lecteur(g.video, true);
    brancherVideos(affiche);
    suspendre(true); // coupe la musique de la page pendant la vidéo
  }
  elContenu.addEventListener('keydown', (e) => {
    const affiche = e.target.closest('.affiche-video');
    if (affiche && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); lancerAffiche(affiche); }
  });

  // Zone de l'accueil qui propose plusieurs onglets (ex. la boule à facettes)
  function ouvrirChoix(z) {
    // Chaque choix : "famille" (affiche le nom) ou { vers: "famille", emoji: "☀️" } (affiche l'emoji)
    const liens = (z.choix || []).map((c) => {
      const id = typeof c === 'string' ? c : c.vers;
      const o = page(id);
      if (!o) return '';
      const emoji = typeof c === 'object' && c.emoji;
      return '<a class="choix-onglet' + (emoji ? ' avec-emoji' : '') + '" href="#' + esc(id) + '" aria-label="' + esc(o.nom) + '"' +
        ' style="--accent:' + esc(o.couleur || '#ff6b57') + '">' + esc(emoji || o.nom) + '</a>';
    }).join('');
    ouvrirModale('<nav class="choix-onglets" aria-label="Onglets">' + liens + '</nav>');
  }

  elContenu.addEventListener('click', (e) => {
    const zoneChoix = e.target.closest('.zone[data-zone]');
    if (zoneChoix) { ouvrirChoix((accueil.zones || [])[zoneChoix.dataset.zone] || {}); return; }
    const affiche = e.target.closest('.affiche-video');
    if (affiche) { lancerAffiche(affiche); return; }
    const cadeau = e.target.closest('.cadeau-secret');
    if (cadeau) {
      const p = portes.find((x) => x.id === cadeau.dataset.porte);
      if (!p) return;
      if (TOUT) location.hash = p.id;
      else ouvrirMotDePasse(p);
      return;
    }
    const carte = e.target.closest('[data-ami]');
    if (!carte) return;
    const a = tousAmis.find((x) => x.id === carte.dataset.ami);
    if (a) ouvrirAmi(a);
  });

  /* ---------------- Fenêtre ---------------- */
  function ouvrirModale(html) {
    elModaleContenu.innerHTML = html;
    elModale.hidden = false;
    document.body.classList.add('sans-scroll');
  }
  function fermerModale(silencieux) {
    if (elModale.hidden) return;
    elModale.hidden = true;
    elModaleContenu.innerHTML = '';
    document.body.classList.remove('sans-scroll');
    if (!silencieux) afficher(true);
  }
  elModale.addEventListener('click', (e) => { if (e.target.closest('[data-fermer]')) fermerModale(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermerModale(); });

  function secouer(form, message) {
    $('.retour', elModaleContenu).textContent = message;
    form.classList.remove('secoue');
    void form.offsetWidth;
    form.classList.add('secoue');
  }

  /* ---------------- Cadeau secret : mot de passe → la porte s'ouvre ---------------- */
  function ouvrirMotDePasse(p) {
    ouvrirModale(
      '<div class="porte-anim" aria-hidden="true"><span class="porte-cadre"><span class="porte-lumiere"></span>' +
        '<span class="porte-battant"><span class="poignee"></span></span></span></div>' +
      '<h2 class="modale-titre">' + esc(p.question || 'Mot de passe') + '</h2>' +
      '<form class="devinette" autocomplete="off">' +
        '<input class="champ" name="mdp" type="text" placeholder="Ta réponse…" aria-label="Ta réponse" autocapitalize="off" spellcheck="false">' +
        '<button class="btn" type="submit">Ouvrir</button>' +
      '</form>' +
      '<p class="retour" aria-live="polite"></p>'
    );
    const form = $('.devinette', elModaleContenu);
    const champ = $('.champ', form);
    setTimeout(() => champ.focus(), 50);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!normaliser(champ.value)) return;
      if ([].concat(p.motDePasse).map(normaliser).includes(normaliser(champ.value))) {
        portesOuvertes.add(p.id);
        champ.disabled = true;
        $('.retour', elModaleContenu).textContent = '';
        $('.porte-anim', elModaleContenu).classList.add('ouverte');
        setTimeout(() => { location.hash = p.id; }, 1400);
        return;
      }
      secouer(form, 'Ce n\'est pas ça…');
      champ.select();
    });
  }

  /* ---------------- Rébus ---------------- */
  function pointsEssais(utilises) {
    let h = '';
    for (let i = 0; i < MAX; i++) h += '<span class="point' + (i < utilises ? ' utilise' : '') + '"></span>';
    return h;
  }

  function ouvrirAmi(a) {
    if (estOuvert(a)) { afficherVideoAmi(a, 'revoir'); return; }

    // Avec un rébus : rébus + bouton « Un indice ? ». Sans rébus : l'indice s'affiche directement.
    const aUnRebus = !!(a.rebusImage || a.rebus);
    const contenu = a.rebusImage
      ? '<img class="rebus-image" src="' + esc(a.rebusImage) + '" alt="Rébus">'
      : aUnRebus ? '<span class="rebus-texte">' + esc(a.rebus) + '</span>'
      : '<span class="rebus-indice">' + esc(a.indice || '?') + '</span>';
    const plusieurs = nomsDe(a).length > 1;

    ouvrirModale(
      '<h2 class="modale-titre">' + (aUnRebus ? 'Qui se cache derrière ce rébus ?' : 'Qui se cache derrière cette carte ?') + '</h2>' +
      '<div class="rebus">' + contenu + '</div>' +
      (aUnRebus && a.indice ? '<button class="btn-indice" type="button">Un indice ?</button><p class="indice" hidden>' + esc(a.indice) + '</p>' : '') +
      '<form class="devinette" autocomplete="off">' +
        '<input class="champ" name="reponse" type="text" placeholder="' + (plusieurs ? 'Tape les prénoms…' : 'Tape le prénom…') + '" aria-label="Prénom" autocapitalize="words" spellcheck="false">' +
        '<button class="btn" type="submit">Valider</button>' +
      '</form>' +
      '<div class="essais" aria-label="Essais">' + pointsEssais(essaisUtilises(a)) + '</div>' +
      '<p class="retour" aria-live="polite"></p>'
    );

    const form = $('.devinette', elModaleContenu);
    const champ = $('.champ', form);
    const btnIndice = $('.btn-indice', elModaleContenu);
    if (btnIndice) btnIndice.addEventListener('click', () => { btnIndice.hidden = true; $('.indice', elModaleContenu).hidden = false; });
    setTimeout(() => champ.focus(), 50);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!normaliser(champ.value)) return;
      const utilises = essaisUtilises(a) + 1;

      if (bonneReponse(a, champ.value)) {
        majCarte(a, { statut: 'trouve', essais: utilises });
        confettis();
        afficherVideoAmi(a, 'trouve');
        return;
      }
      if (utilises >= MAX) {
        majCarte(a, { statut: 'revele', essais: utilises });
        afficherVideoAmi(a, 'revele');
        return;
      }
      majCarte(a, { statut: 'mystere', essais: utilises });
      $('.essais', elModaleContenu).innerHTML = pointsEssais(utilises);
      secouer(form, 'Ce n\'est pas ça…');
      champ.select();
    });
  }

  // Pas de message (« Bravo… ») : juste la vidéo.
  function afficherVideoAmi(a) {
    suspendre(true);
    ouvrirModale(
      '<div class="modale-video">' + lecteur(a.video, true) + '</div>' +
      (a.message ? '<p class="petit-mot">' + esc(a.message) + '</p>' : '')
    );
  }

  /* ---------------- Playlist ---------------- */
  function renderPlaylist() {
    const sons = playlist.sons || [];
    elContenu.innerHTML =
      '<section aria-label="Notre playlist">' +
        (playlist.intro ? '<p class="intro">' + esc(playlist.intro) + '</p>' : '') +
        '<ol class="liste-sons">' + sons.map((s, i) =>
          '<li class="son">' +
            '<span class="son-num">' + String(i + 1).padStart(2, '0') + '</span>' +
            '<div class="son-infos">' +
              '<strong>' + esc(s.titre) + '</strong>' +
              (s.artiste ? '<span class="son-artiste">' + esc(s.artiste) + '</span>' : '') +
              (s.pourquoi ? '<span class="son-pourquoi">' + esc(s.pourquoi) + '</span>' : '') +
              (s.fichier ? '<audio controls preload="none" src="' + esc(s.fichier) + '"></audio>' : '') +
            '</div>' +
            (s.lien ? '<a class="btn btn-petit" href="' + esc(s.lien) + '" target="_blank" rel="noopener">Écouter ↗</a>' : '') +
          '</li>').join('') +
        '</ol>' +
      '</section>';

    const lecteurs = elContenu.querySelectorAll('.son audio');
    lecteurs.forEach((el) => {
      el.addEventListener('play', () => {
        lecteurs.forEach((autre) => { if (autre !== el) autre.pause(); });
        suspendre(true);
      });
      el.addEventListener('pause', () => { if (![...lecteurs].some((x) => !x.paused)) suspendre(false); });
    });
  }

  /* ---------------- Surprise finale ---------------- */
  function renderSurprise() {
    if (!surpriseDebloquee()) {
      elContenu.innerHTML =
        '<section class="surprise verrouillee" aria-label="Surprise finale">' +
          '<div class="cadeau-geant" aria-label="Verrouillée"><span class="cadeau-boite"><span class="cadeau-couvercle"></span><span class="noeud"></span><span class="cadenas-css"></span></span></div>' +
        '</section>';
      return;
    }
    elContenu.innerHTML =
      '<section class="surprise" aria-label="Surprise finale">' +
        (surprise.message ? '<p class="intro">' + esc(surprise.message) + '</p>' : '') +
        lecteur(surprise.video, false) +
      '</section>';
    brancherVideos(elContenu);
    if (!etat.surpriseVue) {
      etat.surpriseVue = true;
      sauver();
      setTimeout(() => confettis(260), 200);
    }
  }

  /* ---------------- Confettis ---------------- */
  const COULEURS_CONFETTIS = ['#ff6b57', '#ffc94d', '#4fa3e0', '#9b6dd6', '#7bd389', '#ff9ecd'];
  const canvas = $('#confettis');
  const ctx = canvas.getContext('2d');
  let particules = [];
  let anim = null;
  let W = 0, H = 0;
  function redim() {
    const dpr = window.devicePixelRatio || 1;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', redim);
  function confettis(n) {
    n = n || 180;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) n = 40;
    redim();
    for (let i = 0; i < n; i++) {
      particules.push({
        x: Math.random() * W, y: -20 - Math.random() * H * 0.6,
        vx: (Math.random() - 0.5) * 2.5, vy: 2 + Math.random() * 3,
        r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.2,
        w: 6 + Math.random() * 6, h: 9 + Math.random() * 8,
        c: COULEURS_CONFETTIS[i % COULEURS_CONFETTIS.length], t: Math.random() * 100,
      });
    }
    if (!anim) anim = requestAnimationFrame(boucle);
  }
  function boucle() {
    ctx.clearRect(0, 0, W, H);
    particules.forEach((p) => {
      p.t++; p.x += p.vx + Math.sin(p.t / 12) * 0.7; p.y += p.vy; p.vy += 0.02; p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.t / 8));
      ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    particules = particules.filter((p) => p.y < H + 40);
    if (particules.length) anim = requestAnimationFrame(boucle);
    else { anim = null; ctx.clearRect(0, 0, W, H); }
  }

  /* ---------------- Écran d'entrée ---------------- */
  const entree = C.entree || {};
  $('#btn-entree').textContent = entree.bouton || "C'est parti ZENZATION ZENZATIONEL 🎉";

  // Mot de passe pour ouvrir le site (demandé à chaque visite)
  const mdpSite = C.motDePasseSite || {};
  const reponsesSite = [].concat(mdpSite.reponses || []).filter(Boolean);
  if (reponsesSite.length && !TOUT) {
    const form = $('#porte-site'), champ = $('#porte-site-champ'), erreur = $('.porte-site-erreur');
    $('#porte-site-question').textContent = mdpSite.question || 'Mot de passe';
    form.hidden = false;
    $('#btn-entree').hidden = true;
    setTimeout(() => champ.focus(), 100);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!normaliser(champ.value)) return;
      if (reponsesSite.map(normaliser).includes(normaliser(champ.value))) {
        form.hidden = true;
        champ.blur();
        $('#btn-entree').hidden = false;
      } else {
        erreur.textContent = "Ce n'est pas ça…";
        form.classList.remove('secoue'); void form.offsetWidth; form.classList.add('secoue');
        champ.select();
      }
    });
  }
  $('#btn-entree').addEventListener('click', () => {
    elEntree.classList.add('sortie');
    setTimeout(() => { elEntree.hidden = true; }, 600);
    elApp.hidden = false;
    deverrouillerMusiques();
    confettis(120);
    afficher();
  });
})();
