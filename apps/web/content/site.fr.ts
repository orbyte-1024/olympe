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
};

export type SiteMessages = typeof site;
export default site;
