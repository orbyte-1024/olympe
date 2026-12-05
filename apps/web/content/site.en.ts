import type { SiteMessages } from "./site.fr";

const site: SiteMessages = {
  meta: {
    title: "Olympe — digital made readable for everyone",
    description:
      "An app that reads the page aloud, adapts the display to each person and keeps working on a weak connection. In French, Malagasy and English.",
  },
  header: {
    home: "Olympe, back to top",
    nav: {
      howItWorks: "How it works",
      features: "Features",
      accessibility: "Accessibility",
      audience: "Who it’s for",
      faq: "Questions",
    },
    cta: "Open Olympe",
    openMenu: "Open menu",
    closeMenu: "Close menu",
  },
  heroSection: {
    title: "Digital, readable by everyone",
  },
  cta: {
    title: "Try Olympe on your phone",
    body: "Open the app in your browser, or install it on Android. Your reading settings follow you from the very first launch.",
    primary: "Open Olympe",
    secondary: "Install on Android",
  },
  footer: {
    tagline: "Digital, readable by everyone.",
    icons: {
      discover: "Discover the app",
      install: "Android install link",
      faq: "Frequently asked questions",
      webapp: "Open the web app",
    },
    columns: {
      discover: "Discover",
      app: "App",
      event: "Hackathon",
      help: "Help",
    },
    links: {
      howItWorks: "How it works",
      features: "Features",
      accessibility: "Accessibility",
      audience: "Who it’s for",
      webapp: "Open the web app",
      install: "Install on Android",
      comfort: "Reading comfort",
      login: "Open Olympe",
      city: "Antananarivo, Madagascar",
      faq: "Frequently asked questions",
      languages: "French, Malagasy, English",
      localSettings: "Settings stay on your device",
      noAccount: "No account required",
    },
    copyright: "© 2026 Olympe",
    madeAt: "Built at the “Inclusion through digital” hackathon",
  },
  services: {
    watermark: "ACCESSIBLE",
    eyebrow: "Why Olympe",
    title: "Digital services still leave too many people behind",
    problem: "Text that is too small, instructions in a foreign language, a video without subtitles: one detail is enough to turn an online task into a wall.",
    answer: "Olympe removes these barriers for people who are blind or have low vision, deaf, with reduced mobility or less at ease with reading, even on a modest phone and a fragile connection.",
    waysTitle: "Three ways to read differently",
    waysIntro: "Listen, navigate and adjust the interface the way you need, with no account and no complicated setup.",
    items: {
      listen: {
        title: "Listen to the page",
        description: "Every text can be read aloud on demand, and resumes where you stopped.",
      },
      navigate: {
        title: "Navigate without a mouse",
        description: "Keyboard, touch or voice: every action stays reachable, with a marker always visible.",
      },
      adjust: {
        title: "Adjust the display",
        description: "Text size, contrast and animations change in one tap and are remembered.",
      },
    },
  },
  features: {
    watermark: "COMFORT",
    previewTitle: "Comfort preview",
    largerText: "Larger text",
    highContrast: "High contrast",
    previewHeading: "Your page, your way",
    previewBody: "Try the two buttons above: the text grows, the contrast gets stronger. In Olympe, these choices stay on your device.",
    title: "Reading comfort that adjusts and remembers",
    intro: "Everyone picks what helps them read. Preferences apply as soon as the page opens, with no need to start over on every visit.",
    list: [
      "Three text sizes",
      "High contrast",
      "Dyslexia-friendly font",
      "Reduced motion",
      "Read aloud",
      "French, Malagasy and English",
    ],
  },
  inclusion: {
    title: "More than a screen reader",
    intro: "Olympe also supports people who communicate differently, or who don’t always have a network.",
    items: {
      assistant: {
        title: "An assistant that acts",
        body: "Ask “make the text bigger” or “switch to Malagasy”: the assistant adjusts the interface for you.",
      },
      atlas: {
        title: "Learn sign language",
        body: "Atlas offers short lessons: alphabet, greetings, emergencies and everyday phrases.",
      },
      offline: {
        title: "Works offline",
        body: "On a slow or missing connection, the app gets lighter and keeps the essentials within reach.",
      },
    },
  },
  principles: {
    staticTitle: "Accessible digital services meet four requirements.",
    eyebrow: "Four principles for accessible digital services",
    footnote: "Inclusion is tested with the people who actually use digital services.",
    navLabel: "Accessibility principles",
    progressLabel: "Principles progress",
    items: {
      perceivable: {
        title: "Perceivable",
        description: "Information stays available without relying on a single sense: text, sound and visual cues complement each other.",
      },
      operable: {
        title: "Operable",
        description: "Every action works with a keyboard, by touch and with assistive technologies.",
      },
      understandable: {
        title: "Understandable",
        description: "Words, instructions and errors clearly say what is happening and what to do.",
      },
      robust: {
        title: "Robust",
        description: "The interface works with common devices, browsers and assistive technologies.",
      },
    },
  },
};

export default site;
