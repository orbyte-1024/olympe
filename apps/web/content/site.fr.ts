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
  scenarios: {
    title: "Pensé pour des situations bien réelles",
    items: {
      lowVision: {
        name: "Vue qui baisse",
        role: "Lecture à voix haute",
        content: "Le texte s’agrandit, le contraste se renforce, et la page se lit à voix haute quand les yeux fatiguent.",
      },
      deaf: {
        name: "Personne sourde",
        role: "Sous-titres et langue des signes",
        content: "Les vidéos sont sous-titrées, et Atlas aide l’entourage à apprendre les premiers signes.",
      },
      mobility: {
        name: "Mobilité réduite",
        role: "Navigation sans souris",
        content: "Chaque action se fait au clavier ou à la voix, sans geste précis ni bouton minuscule.",
      },
      literacy: {
        name: "Peu à l’aise avec l’écrit",
        role: "Langage simple",
        content: "Une phrase, une idée : l’assistant reformule un texte compliqué et le lit à voix haute.",
      },
      network: {
        name: "Réseau capricieux",
        role: "Mode léger et hors ligne",
        content: "Sur une connexion lente, les médias s’allègent et l’essentiel reste disponible sans réseau.",
      },
      malagasy: {
        name: "Malgachophone",
        role: "Trois langues",
        content: "L’interface passe du français au malgache ou à l’anglais, en un geste ou par une simple demande.",
      },
    },
  },
  faq: {
    title: "Questions fréquentes",
    intro: "Ce qu’il faut savoir avant d’ouvrir Olympe pour la première fois.",
    search: "Chercher dans les questions",
    noResults: "Aucune question ne correspond. Essayez un autre mot.",
    items: {
      account: {
        question: "Faut-il créer un compte pour utiliser Olympe ?",
        answer: "Non. Vous pouvez tout utiliser en mode invité. Un compte sert seulement à retrouver vos réglages sur un autre appareil.",
      },
      team: {
        question: "Qui a conçu Olympe ?",
        answer: "Une équipe du hackathon « Inclusion à travers le digital » à Antananarivo, organisé par Red Shalk Inclusion, JCI Antananarivo et In Charge Madagascar.",
      },
      languages: {
        question: "Quelles langues sont disponibles ?",
        answer: "Le français, le malgache et l’anglais. Vous changez de langue depuis le menu ou en le demandant à l’assistant.",
      },
      offline: {
        question: "L’application fonctionne-t-elle sans internet ?",
        answer: "Oui pour l’essentiel. Une fois ouverte une première fois, la web app garde ses pages principales hors ligne, et l’application Android sait exécuter les commandes de base sans réseau.",
      },
      data: {
        question: "Que deviennent mes réglages et mes données ?",
        answer: "Vos préférences de lecture restent sur votre appareil. Rien ne décrit votre santé ou votre handicap, et aucune de ces informations n’est envoyée à l’assistant.",
      },
      install: {
        question: "Comment installer l’application sur Android ?",
        answer: "Scannez le QR code de la page d’installation avec l’appareil photo de votre téléphone, puis ouvrez le fichier APK téléchargé.",
      },
    },
  },
  auth: {
    tagline: "Un espace numérique pensé pour accueillir chacun.",
    loginTitle: "Connexion",
    registerTitle: "Créer un compte",
    loginIntro: "Accédez à votre espace Olympe.",
    registerIntro: "Rejoignez Olympe et accédez à votre espace.",
    fullName: "Nom complet",
    fullNamePlaceholder: "Votre nom",
    email: "Adresse e-mail",
    emailPlaceholder: "nom@exemple.com",
    password: "Mot de passe",
    passwordPlaceholder: "8 caractères minimum",
    showPassword: "Afficher",
    hidePassword: "Masquer",
    loginSubmit: "Accéder à Olympe",
    registerSubmit: "Créer mon compte",
    hasAccount: "Déjà un compte ?",
    noAccount: "Pas encore de compte ?",
    toLogin: "Se connecter",
    toRegister: "Créer un compte",
    invalid: "Vérifiez votre nom, votre adresse e-mail et votre mot de passe (8 caractères minimum).",
    unavailable: "La connexion sera disponible lorsque le service Olympe sera relié à l’application.",
    loginMetaTitle: "Connexion à Olympe",
    registerMetaTitle: "Créer un compte Olympe",
    registerMetaDescription: "Créez votre compte Olympe.",
  },
  installPage: {
    metaTitle: "Installation Android — Olympe",
  },
  profileNotes: {
    label: "Mes notes",
    hint: "Gardées uniquement sur cet appareil, jamais envoyées.",
  },
  dictation: {
    record: "Dicter",
    stop: "Arrêter la dictée",
    recording: "Enregistrement en cours, {limit} maximum. Appuyez sur Arrêter la dictée pour terminer.",
    transcribing: "Transcription en cours…",
    previewReady: "Transcription prête : relisez-la et corrigez-la avant de l’insérer.",
    preview: "Texte dicté (modifiable)",
    insert: "Insérer",
    discard: "Annuler",
    undo: "Annuler l’insertion",
    errors: {
      denied: "Micro refusé. Autorisez le micro dans les réglages du site (icône à gauche de l’adresse), puis réessayez. Vous pouvez aussi taper au clavier.",
      no_microphone: "Aucun micro disponible. Branchez-en un ou tapez au clavier.",
      unsupported: "La dictée n’est pas disponible dans ce navigateur. Tapez au clavier.",
      empty: "Aucune parole détectée. Parlez plus près du micro et réessayez.",
      too_large: "Enregistrement trop long. Dictez une phrase plus courte.",
      offline: "Pas de connexion : la dictée a besoin d’Internet. Tapez au clavier ou réessayez plus tard.",
      rate_limited: "Trop de dictées à la fois. Réessayez dans une minute.",
      failed: "La dictée n’a pas abouti. Réessayez ou tapez au clavier.",
    },
  },
  assistant: {
    label: "Demander à l’assistant",
    placeholder: "Ex. : agrandis le texte, lis la page",
    send: "Envoyer",
    sending: "Envoi…",
    stop: "Arrêter la lecture",
    error: "La demande n’a pas abouti. Réessayez.",
    rateLimited: "Trop de demandes d’un coup. Réessayez dans une minute.",
    noSpeech: "La lecture à voix haute n’est pas disponible sur ce navigateur.",
    done: "C’est fait.",
    notUnderstood: "Je n’ai pas compris. Essayez « agrandis le texte », « passe en malgache » ou « lis la page ».",
    unavailable: "L’assistant n’est pas disponible pour le moment. Essayez « agrandis le texte », « passe en malgache » ou « lis la page » : ces commandes marchent toujours.",
    fallbackDone: "C’est fait. L’assistant complet n’est pas disponible pour le moment, mais cette commande marche toujours.",
  },
};

export type SiteMessages = typeof site;
export default site;
