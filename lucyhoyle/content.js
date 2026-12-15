const circuit = "https://growthcircuit.club";
const linkedin = "https://www.linkedin.com/in/lucyjanehoyle/";

export const copy = {
  tagline: ["Content engineer & community builder", "Ingénieure de contenu et créatrice de communautés"],
  map: ["Town map", "Plan"],
  edit: ["Edit avatar", "Mon avatar"],
  create: ["Create your avatar", "Crée ton avatar"],
  start: ["Explore as Lucy", "Explorer avec Lucy"],
  looks: ["Choose a starting look", "Choisis un modèle"],
  shuffle: ["Surprise me", "Au hasard"],
  turn: ["Turn around", "Retourner"],
  original: ["Original", "D’origine"],
  save: ["Let’s explore", "En route !"],
  walk: ["Scroll to walk", "Défile pour avancer"],
  swipe: ["Swipe to walk", "Glisse pour avancer"],
  back: ["Back to the start", "Retour au départ"],
  language: ["Change language", "Changer de langue"],
  flag: ["Switch to French · Normandy", "Passer en anglais · Bristol"],
  music: ["Town music", "Musique de la ville"],
  close: ["Close", "Fermer"],
  help: ["How to explore", "Comment explorer"],
  welcome: ["Welcome to my little town!", "Bienvenue dans ma petite ville !"],
  instructions: [
    "Scroll, swipe or use ↑ and ↓ to walk. Pick any sign or doorway to go inside. You can also use ← and → to visit the nearest shops, or the town map to go anywhere.",
    "Fais défiler la rue ou utilise ↑ et ↓ pour avancer. Touche une enseigne ou une porte pour entrer. Utilise ← et → pour visiter les boutiques les plus proches ou le plan pour aller où tu veux.",
  ],
  tip: [
    "Try the flag on the town hall to swap the Bristol skyline for the hills of Normandy.",
    "Touche le drapeau de la mairie pour passer des collines normandes à la vue sur Bristol.",
  ],
  inspiration: ["The street behind the town", "La rue qui a inspiré ma ville"],
  return: ["Back to the street", "Retour dans la rue"],
  about: ["About me", "Qui suis-je ?"],
  library: ["Library", "Bibliothèque"],
  theatre: ["Theatre", "Théâtre"],
  cafe: ["Café", "Café"],
  workshop: ["Workshop", "Atelier"],
};

// English first, French second. Links lead to Lucy’s original English-language work.
export const rooms = {
  about: {
    title: ["Hi, I’m Lucy!", "Salut, moi c’est Lucy !"],
    description: [
      "I’m a Senior Content Engineer at Carta, based in Brooklyn. I co-founded Growth Circuit with Nick Lafferty so people building tools for marketing could meet and learn from each other.",
      "Je suis ingénieure de contenu senior chez Carta, à Brooklyn. Avec Nick Lafferty, j’ai cofondé Growth Circuit pour réunir les personnes qui créent des outils marketing et leur permettre d’apprendre ensemble.",
    ],
    links: [
      ["Find me on LinkedIn", "Retrouve-moi sur LinkedIn", linkedin],
      ["My Growth Circuit profile", "Mon profil Growth Circuit", `${circuit}/people/lucy-jane-hoyle`],
    ],
  },
  library: {
    title: ["Writing", "Mes articles"],
    description: [
      "A few things I’ve written and co-written, from new roles in growth to the experiments people bring to our Friday Show & Tell.",
      "Quelques textes que j’ai écrits seule ou à plusieurs, des nouveaux métiers du marketing aux expériences présentées le vendredi à nos Show & Tell.",
    ],
    links: [
      ["The best jobs in growth and marketing", "Les meilleures offres d’emploi en marketing", `${circuit}/jobs/2026-11-03`],
      ["Job roundups, outreach and an AI editor", "Offres d’emploi, prospection et édition par IA", `${circuit}/blog/show-and-tell-job-roundups-visitor-outreach-ai-editing`],
      ["Proactive agents and agent marketing", "Agents proactifs et marketing pour les agents", `${circuit}/blog/show-and-tell-proactive-agents`],
    ],
  },
  theatre: {
    title: ["Speaking", "Mes interventions"],
    description: [
      "How do you share AI tools across a whole marketing team? On the Growth Circuit podcast I talked about what happened when our collection of Claude skills outgrew a shared Google Drive.",
      "Comment partager des outils d’IA dans toute une équipe marketing ? Sur le podcast Growth Circuit, je raconte pourquoi un dossier Google Drive ne suffisait plus pour nos compétences Claude.",
    ],
    links: [
      ["Watch the conversation on YouTube", "Voir la discussion sur YouTube", "https://www.youtube.com/watch?v=0ledpRF5LTI&t=855"],
      ["Read the AI survey behind the episode", "Lire l’enquête sur l’IA", `${circuit}/blog/how-ai-pilled-marketers-use-ai`],
      ["Invite me to speak", "M’inviter à intervenir", linkedin],
    ],
  },
  cafe: {
    title: ["Community", "La communauté"],
    description: [
      "Grab a matcha and come meet the people at Growth Circuit. We host events in New York and get together online on Fridays to show each other what we’re building.",
      "Prends un matcha et viens rencontrer la communauté Growth Circuit. On organise des événements à New York et on se retrouve en ligne le vendredi pour présenter nos projets.",
    ],
    links: [
      ["Find a gathering", "Voir les événements", `${circuit}/events`],
      ["Meet the members", "Rencontrer les membres", `${circuit}/people`],
      ["Join Growth Circuit", "Rejoindre Growth Circuit", `${circuit}/apply`],
    ],
  },
  workshop: {
    title: ["Projects", "Mes projets"],
    description: [
      "I build spaces for marketing engineers to find one another, share their work and discover their next role. Here are a few places to start.",
      "Je crée des espaces où les ingénieurs marketing peuvent se rencontrer, partager leurs projets et trouver leur prochain poste. Voici quelques pistes à explorer.",
    ],
    links: [
      ["Growth Circuit · the community", "Growth Circuit · la communauté", circuit],
      ["The marketing jobs newsletter", "La lettre des métiers du marketing", `${circuit}/newsletter?type=jobs`],
      ["The NYC events newsletter", "La lettre des événements à New York", `${circuit}/newsletter`],
    ],
  },
};
