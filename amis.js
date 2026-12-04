/* ==========================================================================
   AMIS.JS — LE SEUL FICHIER À MODIFIER
   Tout le contenu du site se règle ici : prénoms, rébus, indices, vidéos,
   musiques, images de fond, playlist et surprise finale.

   Chemins des fichiers : relatifs au dossier du site, ex. "videos/famille/pierre.mp4"
   Vidéos acceptées : fichier .mp4, lien YouTube (même non répertorié) ou lien Google Drive.

   Musiques : chaque page a la sienne (champ "musique"), jouée une seule fois puis coupée.
   "debutMusique" = en secondes, où la musique commence (pour sauter un silence au début).
   ========================================================================== */

// Raccourci pour une série de photos numérotées : serie("photos/famille", 24)
// → "photos/famille/1.jpg", "photos/famille/2.jpg", … "photos/famille/24.jpg"
function serie(dossier, nombre) {
  return Array.from({ length: nombre }, (_, i) => dossier + "/" + (i + 1) + ".jpg");
}

/* ---------- INDICES À PLACER (pas encore utilisés sur le site) ----------
   À brancher dans le bon onglet quand les vidéos arrivent.

   Alaa      : Je suis la type b de notre chambre
   Maman     : Je suis ton journal intime
   Papa      : Almond dad
   Youcef    : 4/4
   Ahmed     : j'ai le dos cassé en Australie
   Nour      : sœur de cœur et de prénom
   Aïssatou  : je suis la cheffe de la bande
   Déjà en place : Agathe, Julien & Jérémie (porte Zigzag)
                   Fanny, Lisa, Célia, Pierre, Chaymae & Shamanthy (École)
                   Lucie, Morgane, Prisca, Kenza (Avant EM)
   ------------------------------------------------------------------------ */

const CONFIG = {
  prenom: "Sylvie",

  // À passer sur true quand Sylvie a tout fini : tout reste ouvert à vie,
  // sur n'importe quel appareil (puis remettre le site en ligne).
  toutDebloque: false,

  essais: 3,                 // nombre d'essais par rébus
  volumeMusique: 0.35,       // volume de la musique (0 à 1)

  /* ---------- Mot de passe pour ouvrir le site ---------- */
  // Demandé à chaque visite, avant le bouton « C'est parti ».
  // Majuscules / accents / espaces ignorés. Laisser reponses: [] pour ne rien demander.
  motDePasseSite: {
    question: "marjolaine, béatrice et ??",
    reponses: ["sylvie"],
  },

  /* ---------- Écran d'entrée ---------- */
  entree: {
    bouton: "C'est parti ZENZATION ZENZATIONEL 🎉",
  },

  /* ---------- Accueil ---------- */
  accueil: {
    fond: "images/accueil.jpg",
    message: "",             // optionnel : un petit mot affiché sous l'image
    musique: "musiques/accueil.mp3",   // démarre quand elle appuie sur « C'est parti… »
    debutMusique: 0,

    // Zones cliquables posées sur les stickers de l'image (en % de l'image).
    // Pour les voir et les régler : ouvre le site avec ?zones à la fin de l'adresse.
    //   x / y = coin haut-gauche, largeur / hauteur = taille
    zones: [
      { vers: "famille",  x: 3.7,  y: 17,   largeur: 8.2,  hauteur: 13.5 }, // cœur « LOVE YOU »
      { vers: "ecole",    x: 1.5,  y: 41,   largeur: 5.8,  hauteur: 12.5 }, // ballons
      { vers: "avant-em", x: 73.6, y: 14,   largeur: 9.2,  hauteur: 19 },   // coupes de champagne
      // boule à facettes : ouvre un choix entre plusieurs onglets
      { choix: [
          { vers: "famille", emoji: "☀️" },
          { vers: "avant-em", emoji: "🎀" },
          { vers: "ecole",   emoji: "✈️" },
        ], x: 54.3, y: 16.3, largeur: 15, hauteur: 27.5 },
    ],
  },

  /* ---------- Les groupes ---------- */
  groupes: [
    {
      id: "famille",          // identifiant unique, sans espace ni accent
      nom: "Famille",
      couleur: "#2f6fb0",
      musique: "musiques/famille.m4a",
      debutMusique: 0,
      // Fond de l'onglet :
      //   "images/x.jpg"          → un vision board déjà monté, en plein écran
      //   ["a.jpg", "b.jpg", …]   → des photos, que le site dispose en collage
      fond: "images/famille.jpg",
      // Photos montrées en premier quand elle ouvre l'onglet (elle les fait défiler),
      // puis les cartes Mystère apparaissent. Laisser [] pour aller directement aux cartes.
      // Pour ajouter des photos : les nommer 27.jpg, 28.jpg… et changer le nombre.
      photos: serie("photos/famille", 26),
      // Tant qu'il n'y a pas de cartes : bandeau de cinéma après les photos.
      bientot: "Coming soon",
      amis: [
        // Modèle de carte, quand la vidéo arrive :
        // { prenom: "Maman", indice: "Je suis ton journal intime", video: "videos/famille/maman.mp4" },
      ],
    },
    {
      id: "ecole",
      nom: "École",
      couleur: "#4f7fc4",
      musique: "musiques/ecole.m4a",
      debutMusique: 0,
      fond: "images/recadrees/ecole.jpg",
      photos: serie("photos/ecole", 55),
      amis: [
        { prenom: "Fanny", indice: "« je suis confuse 🫢 »", video: "videos/ecole/fanny.mp4" },
        { prenom: "Lisa",  indice: "Je suis bizarre", video: "videos/ecole/lisa.mp4" },
        { prenom: "Célia", indice: "je suis ta deuxième kabyle préférée", video: "videos/ecole/celia.mp4" },
        { prenom: "Pierre", indice: "« T'es trop CONNE »", video: "videos/ecole/pierre.mp4" },
        {
          prenoms: [["Chaymae", "Chaimae", "Chaima"], ["Shamanthy", "Sham"]],
          indice: "couteau et cuillère",
          video: "videos/ecole/chaymae-shamanthy.mp4",
        },
      ],
    },
    {
      id: "avant-em",
      nom: "Avant EM",
      couleur: "#2b2b2b",
      musique: "musiques/avant-em.m4a",
      debutMusique: 0,
      fond: "images/avant-em.jpg",
      photos: serie("photos/avant-em", 6),
      decalagePhotos: 11,     // descend les photos (en % de la hauteur d'écran) pour libérer le titre
      amis: [
        { prenom: "Lucie",   indice: "je suis ta blonde du lycée", video: "videos/avant-em/lucie.mp4" },
        { prenom: "Morgane", indice: "shawarma et moi sommes des connaissances aquatesque", video: "videos/avant-em/morgane.mp4" },
        { prenom: "Prisca",  indice: "ton asiat du lycée préféré", video: "videos/avant-em/prisca.mp4" },
        { prenom: "Kenza",   indice: "Finlande = Koulag", video: "videos/avant-em/kenza.mp4" },
      ],
    },
  ],

  /* ---------- Cadeaux secrets ---------- */
  // Chaque cadeau demande un mot de passe et ouvre une nouvelle porte avec ses cartes Mystère.
  portesSecretes: [
    {
      id: "porte-zigzag",              // identifiant unique, sans espace ni accent
      nom: "Zigzag team",
      onglet: "ecole",                 // l'onglet où le cadeau apparaît
      position: "droite",              // "droite" ou "gauche" (en bas de l'écran)
      question: "Nomme un de tes meilleurs souvenirs en Chine",
      motDePasse: "zigzag",            // majuscules / accents / espaces ignorés
      compteDansSurprise: true,        // false = la surprise finale ne nécessite pas ces cartes
      couleur: "#7a3fa0",
      musique: "musiques/zigzag.mp3",
      debutMusique: 0,
      boucle: true,                    // la musique tourne en boucle jusqu'à la première vidéo
      fond: "images/recadrees/zigzag.jpg",
      photos: serie("photos/zigzag", 44),
      amis: [
        {
          prenom: "Agathe",
          indice: "je suis loinnnn",
          video: "videos/zigzag/agathe.mp4",
        },
        {
          // Plusieurs personnes : il faut toutes les nommer, dans n'importe quel ordre.
          // Pour accepter un surnom : ["Jérémie", "Jérém"]
          prenoms: ["Jérémie", "Julien"],
          indice: "LES GARÇONNNSS",
          video: "videos/zigzag/julien-jeremie.mp4",
        },
      ],
    },
    {
      id: "porte-ma",
      nom: "M&A",
      onglet: "ecole",
      position: "gauche",
      question: "Burgundimes",         // la phrase affichée au-dessus du champ
      motDePasse: ["wiliam", "william"],   // plusieurs réponses acceptées
      couleur: "#b8913a",
      musique: "musiques/ma.m4a",
      debutMusique: 0,
      fond: "images/recadrees/ma.jpg",
      // Pas de cartes Mystère ici : une photo, elle clique sur ▶ et la vidéo se lance.
      photo: "",                       // vide = une image tirée de la vidéo
      video: "videos/ma/wiliam.mp4",
    },
  ],

};
