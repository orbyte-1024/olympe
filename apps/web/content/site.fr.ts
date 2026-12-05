// Landing page messages. en and mg are typed against this file: a missing key fails typecheck.
const site = {
  meta: {
    title: "Olympe — le numérique, lisible par chacun",
    description:
      "Une application qui lit la page à voix haute, adapte l’affichage à chacun et fonctionne même avec une connexion fragile. En français, malgache et anglais.",
  },
  header: {
    home: "Olympe, retour en haut de page",
    nav: {
      howItWorks: "Comment ça marche",
      features: "Fonctionnalités",
      accessibility: "Accessibilité",
      audience: "Pour qui",
      faq: "Questions",
    },
    cta: "Accéder à Olympe",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
  },
  heroSection: {
    title: "Le numérique, lisible par chacun",
  },
  cta: {
    title: "Essayez Olympe sur votre téléphone",
    body: "Ouvrez l’application dans votre navigateur, ou installez-la sur Android. Vos réglages de lecture vous suivent dès la première ouverture.",
    primary: "Accéder à Olympe",
    secondary: "Installer sur Android",
  },
  footer: {
    tagline: "Le numérique, lisible par chacun.",
    icons: {
      discover: "Découvrir l’application",
      install: "Lien d’installation Android",
      faq: "Questions fréquentes",
      webapp: "Ouvrir la web app",
    },
    columns: {
      discover: "Découvrir",
      app: "Application",
      event: "Hackathon",
      help: "Aide",
    },
    links: {
      howItWorks: "Comment ça marche",
      features: "Fonctionnalités",
      accessibility: "Accessibilité",
      audience: "Pour qui",
      webapp: "Ouvrir la web app",
      install: "Installer sur Android",
      comfort: "Confort de lecture",
      login: "Accéder à Olympe",
      city: "Antananarivo, Madagascar",
      faq: "Questions fréquentes",
      languages: "Français, malgache, anglais",
      localSettings: "Réglages gardés sur l’appareil",
      noAccount: "Aucun compte obligatoire",
    },
    copyright: "© 2026 Olympe",
    madeAt: "Conçu au hackathon « Inclusion à travers le digital »",
  },
  services: {
    watermark: "ACCESSIBLE",
    eyebrow: "Pourquoi Olympe",
    title: "Le numérique laisse encore trop de monde de côté",
    problem: "Un texte trop petit, une consigne en anglais, une vidéo sans sous-titres : il suffit d’un détail pour qu’une démarche en ligne devienne un mur.",
    answer: "Olympe lève ces obstacles pour les personnes malvoyantes, sourdes, à mobilité réduite ou peu à l’aise avec l’écrit, y compris avec un téléphone modeste et une connexion fragile.",
    waysTitle: "Trois façons de lire autrement",
    waysIntro: "Écoutez, naviguez et ajustez l’interface comme vous en avez besoin, sans compte et sans réglage compliqué.",
    items: {
      listen: {
        title: "Écouter la page",
        description: "Chaque texte se lit à voix haute, à la demande, et reprend là où vous vous êtes arrêté.",
      },
      navigate: {
        title: "Naviguer sans souris",
        description: "Clavier, doigt ou voix : chaque action reste atteignable, avec un repère toujours visible.",
      },
      adjust: {
        title: "Régler l’affichage",
        description: "Taille du texte, contraste et animations s’ajustent en un geste et restent mémorisés.",
      },
    },
  },
  features: {
    watermark: "CONFORT",
    previewTitle: "Aperçu du confort",
    largerText: "Agrandir le texte",
    highContrast: "Contraste élevé",
    previewHeading: "Votre page, à votre mesure",
    previewBody: "Essayez les deux boutons ci-dessus : le texte grandit, le contraste se renforce. Dans Olympe, ces choix restent sur votre appareil.",
    title: "Un confort de lecture qui se règle et se retient",
    intro: "Chacun choisit ce qui l’aide à lire. Les préférences s’appliquent dès l’ouverture de la page, sans avoir à recommencer à chaque visite.",
    list: [
      "Trois tailles de texte",
      "Contraste élevé",
      "Police adaptée à la dyslexie",
      "Animations réduites",
      "Lecture à voix haute",
      "Français, malgache et anglais",
    ],
  },
  inclusion: {
    title: "Plus qu’un lecteur d’écran",
    intro: "Olympe accompagne aussi ceux qui veulent communiquer autrement, ou qui n’ont pas toujours de réseau.",
    items: {
      assistant: {
        title: "Un assistant qui agit",
        body: "Demandez « agrandis le texte » ou « parle en malgache » : l’assistant règle l’interface pour vous.",
      },
      atlas: {
        title: "Apprendre la langue des signes",
        body: "Atlas propose des leçons courtes : alphabet, salutations, urgences et phrases du quotidien.",
      },
      offline: {
        title: "Utilisable hors ligne",
        body: "Sur une connexion lente ou absente, l’application s’allège et garde l’essentiel à portée de main.",
      },
    },
  },
  principles: {
    staticTitle: "Un numérique accessible répond à quatre exigences.",
    eyebrow: "Quatre repères pour un numérique accessible",
    footnote: "L’inclusion se vérifie avec les personnes qui utilisent le numérique.",
    navLabel: "Principes d’accessibilité",
    progressLabel: "Progression des principes",
    items: {
      perceivable: {
        title: "Perceptible",
        description: "Les informations restent accessibles sans dépendre d’un seul sens : le texte, le son et les repères visuels se complètent.",
      },
      operable: {
        title: "Utilisable",
        description: "Chaque action reste possible au clavier, au toucher et avec les technologies d’assistance.",
      },
      understandable: {
        title: "Compréhensible",
        description: "Les mots, les consignes et les erreurs indiquent clairement ce qui se passe et quoi faire.",
      },
      robust: {
        title: "Robuste",
        description: "L’interface fonctionne avec les appareils, navigateurs et technologies d’assistance courants.",
      },
    },
  },
};

export type SiteMessages = typeof site;
export default site;
