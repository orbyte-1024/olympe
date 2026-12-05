import type { LandingContent } from "@/config/content";

// Le nom reste à définir le jour J : le changer ici met à jour l'en-tête et le bouton d'accès.
const APP_NAME = "Inclusion numérique";

export const landing: LandingContent = {
  app: {
    name: APP_NAME,
  },
  meta: {
    title: "Inclusion numérique — un parcours accessible, du premier écran au dernier",
    description:
      "Une application qui lit à voix haute, sous-titre les vidéos et adapte son affichage à chacun. Un parcours en huit étapes, pensé pour celles et ceux que le numérique laisse de côté.",
  },
  labels: {
    skipContent: "Aller au contenu",
    listen: "Écouter",
    stopListening: "Arrêter",
    comfort: "Confort de lecture",
    prev: "Section précédente",
    next: "Section suivante",
    progress: "Progression du parcours",
    loading: "Ouverture du couloir",
    linksJump: "Passer à la suite",
    nav: "Sections du parcours",
    step: (index, total, name) => `Section ${index} sur ${total} : ${name}`,
  },
  hero: {
    id: "ouverture",
    nav: "Ouverture",
    title: "Rendre le numérique lisible, audible, accessible.",
    lead: "Une application qui lit la page, sous-titre les vidéos et s'ajuste à chacun. Ce couloir raconte comment nous l'avons dessinée, niche après niche.",
    hint: "Faites défiler",
    meta: "48 heures · Antananarivo",
    start: "Entrer dans le parcours",
  },
  sections: [
    {
      id: "constat",
      nav: "Le constat",
      title: "L'exclusion commence souvent par un écran.",
      body: "Un texte trop petit, une consigne en anglais, une vidéo sans son : il suffit d'un détail pour qu'une démarche en ligne devienne un mur. Nous sommes partis de ces murs-là.",
      note: "Écrans illisibles, gestes précis, jargon : les mêmes obstacles reviennent.",
    },
    {
      id: "voix",
      nav: "La voix",
      title: "Une voix qui lit, décrit et guide.",
      body: "La page se lit à voix haute, à la demande, jamais toute seule. Les images sont décrites, les étapes annoncées, et l'on peut reprendre là où l'on s'est arrêté.",
      note: "Lecture à la demande, sous-titres synchronisés, reprise possible.",
    },
    {
      id: "acces",
      nav: "L'accès",
      title: "Chaque action s'atteint sans souris.",
      body: "Au clavier, au doigt ou à la voix, les commandes répondent de la même façon. Rien ne dépend d'un geste millimétré, et l'on sait toujours où l'on en est.",
      note: "Tout se rejoint au clavier, et le repère reste visible.",
    },
    {
      id: "confort",
      nav: "Le confort",
      title: "Un confort qui se règle, et qui se retient.",
      body: "Taille du texte, contraste renforcé, animations apaisées : trois réglages simples, mémorisés sur l'appareil. Chacun choisit ce qui l'aide, sans avoir à recommencer.",
      note: "Les préférences restent sur l'appareil et s'appliquent dès l'ouverture.",
    },
    {
      id: "langage",
      nav: "Le langage",
      title: "Des consignes que tout le monde comprend.",
      body: "Une phrase, une idée. Les écrans disent ce qu'ils attendent, ce qui se passe, et ce qu'il reste à faire. Pas de jargon, pas de message d'erreur qui accuse.",
      note: "Français simple, messages directs, erreurs expliquées.",
    },
    {
      id: "terrain",
      nav: "Le terrain",
      title: "Pensé pour les téléphones du quotidien.",
      body: "L'application reste légère et lisible sur un petit écran, avec peu de mémoire et un réseau capricieux. Les images s'allègent d'elles-mêmes, le texte reste net.",
      note: "L'application s'adapte d'elle-même aux téléphones et aux connexions modestes.",
    },
    {
      id: "liens",
      nav: "La suite",
      title: "Le parcours continue avec vous.",
      body: "Deux façons de continuer : ouvrir l'application dans votre navigateur, ou la télécharger sur votre téléphone Android.",
      note: "Choisissez la façon qui vous convient le mieux.",
    },
  ],
  links: {
    webapp: `Accéder à ${APP_NAME}`,
    apk: "Télécharger pour Android",
  },
  organisers: {
    label: "Organisé par",
    event: "Hackathon « Inclusion à travers le digital » · Antananarivo",
  },
  comfort: {
    title: "Confort de lecture",
    intro: "Ajustez la page à votre façon. Vos choix restent sur cet appareil.",
    textSize: "Taille du texte",
    sizes: [
      { value: "s", label: "Petit" },
      { value: "m", label: "Standard" },
      { value: "l", label: "Grand" },
    ],
    contrast: "Contraste élevé",
    reduceMotion: "Réduire les animations",
    close: "Fermer le panneau",
  },
  voice: {
    preparing: "Préparation de la voix",
    script:
      "Bienvenue dans ce parcours. Une application qui lit à voix haute, sous-titre les vidéos et adapte son affichage à chacun. Faites défiler le couloir, ou utilisez les flèches du clavier. Le panneau de confort permet d'agrandir le texte, de renforcer les contrastes et de réduire les animations.",
    cues: [
      "Bienvenue dans ce parcours.",
      "Une application qui lit, sous-titre et s'adapte.",
      "Faites défiler le couloir, ou utilisez les flèches.",
      "Le confort de lecture ajuste texte et contraste.",
    ],
    error: "La lecture vocale n'est pas disponible sur cet appareil. Le texte reste affiché ci-dessous.",
    captionsLabel: "Sous-titres de la présentation",
  },
};
