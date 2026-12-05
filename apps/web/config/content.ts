export type SectionContent = {
  id: string;
  /** Nom court de la puce de navigation. */
  nav: string;
  title: string;
  body: string;
  /** Une ligne de repère, affichée sous un filet. */
  note: string;
};

export type LandingContent = {
  app: { name: string };
  meta: { title: string; description: string };
  labels: {
    skipContent: string;
    listen: string;
    stopListening: string;
    comfort: string;
    prev: string;
    next: string;
    progress: string;
    loading: string;
    linksJump: string;
    nav: string;
    step: (index: number, total: number, name: string) => string;
  };
  hero: {
    id: string;
    nav: string;
    title: string;
    lead: string;
    hint: string;
    meta: string;
    start: string;
  };
  sections: readonly SectionContent[];
  links: {
    webapp: string;
    apk: string;
  };
  organisers: {
    label: string;
    event: string;
  };
  comfort: {
    title: string;
    intro: string;
    textSize: string;
    sizes: readonly { value: "s" | "m" | "l"; label: string }[];
    contrast: string;
    reduceMotion: string;
    close: string;
  };
  voice: {
    preparing: string;
    script: string;
    cues: readonly string[];
    error: string;
    captionsLabel: string;
  };
};
