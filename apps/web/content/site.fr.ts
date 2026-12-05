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
};

export type SiteMessages = typeof site;
export default site;
