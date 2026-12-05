import type { VoiceCue, VoiceLocale } from "../../lib/voice/types";

export const DEFAULT_APP_NAME = "Inclusion Kit";
export const APP_NAME_PLACEHOLDER = "{{appName}}";

export type VoicePlayerLabels = {
  play: string;
  pause: string;
  replay: string;
  showCaptions: string;
  hideCaptions: string;
  captions: string;
  showTranscript: string;
  hideTranscript: string;
  transcript: string;
  preparing: string;
  error: string;
};

type WelcomeScript = {
  cues: readonly VoiceCue[];
};

export const welcomeScripts: Record<VoiceLocale, WelcomeScript> = {
  fr: {
    cues: [
      { startMs: 0, endMs: 2_600, text: `Bienvenue dans ${APP_NAME_PLACEHOLDER}.` },
      {
        startMs: 2_600,
        endMs: 9_200,
        text: "Une application qui lit à voix haute, sous-titre les vidéos et adapte son affichage.",
      },
      {
        startMs: 9_200,
        endMs: 14_800,
        text: "Le panneau de confort agrandit le texte, renforce les contrastes et réduit les animations.",
      },
      { startMs: 14_800, endMs: 18_000, text: "Bonne visite, à votre rythme." },
    ],
  },
  mg: {
    cues: [
      { startMs: 0, endMs: 2_800, text: `Tongasoa eto amin'ny ${APP_NAME_PLACEHOLDER}.` },
      {
        startMs: 2_800,
        endMs: 9_800,
        text: "Rindranasa mamaky mafy, manome dikanteny amin'ny video ary mampifanaraka ny endriny.",
      },
      {
        startMs: 9_800,
        endMs: 15_400,
        text: "Ny tontolon'ny fahazoana mamaky dia mampalehibe ny soratra sy mampitombo ny fifanoherana.",
      },
      { startMs: 15_400, endMs: 18_500, text: "Mirary fitsangatsanganana tsara, araka ny hafainganam-pandehanao." },
    ],
  },
  en: {
    cues: [
      { startMs: 0, endMs: 2_600, text: `Welcome to ${APP_NAME_PLACEHOLDER}.` },
      {
        startMs: 2_600,
        endMs: 9_200,
        text: "An app that reads aloud, captions videos, and adapts its display to every reader.",
      },
      {
        startMs: 9_200,
        endMs: 14_800,
        text: "The reading comfort panel enlarges text, strengthens contrast, and reduces motion.",
      },
      { startMs: 14_800, endMs: 18_000, text: "Enjoy the tour at your own pace." },
    ],
  },
};

export const voicePlayerLabels: Record<VoiceLocale, VoicePlayerLabels> = {
  fr: {
    play: "Lire",
    pause: "Mettre en pause",
    replay: "Recommencer",
    showCaptions: "Afficher les sous-titres",
    hideCaptions: "Masquer les sous-titres",
    captions: "Sous-titres",
    showTranscript: "Afficher la transcription",
    hideTranscript: "Masquer la transcription",
    transcript: "Transcription",
    preparing: "Préparation de la voix",
    error: "La lecture vocale n'est pas disponible sur cet appareil.",
  },
  mg: {
    play: "Hihaino",
    pause: "Hampiato",
    replay: "Averina",
    showCaptions: "Asehoy ny dikanteny",
    hideCaptions: "Afeno ny dikanteny",
    captions: "Dikanteny",
    showTranscript: "Asehoy ny soratra",
    hideTranscript: "Afeno ny soratra",
    transcript: "Soratra",
    preparing: "Manomana ny feo",
    error: "Tsy misy feo amin'ity fitaovana ity.",
  },
  en: {
    play: "Play",
    pause: "Pause",
    replay: "Replay",
    showCaptions: "Show captions",
    hideCaptions: "Hide captions",
    captions: "Captions",
    showTranscript: "Show transcript",
    hideTranscript: "Hide transcript",
    transcript: "Transcript",
    preparing: "Preparing audio",
    error: "Audio playback is not available on this device.",
  },
};

export function renderWelcomeText(text: string, appName = DEFAULT_APP_NAME): string {
  return text.replaceAll(APP_NAME_PLACEHOLDER, appName);
}

export function resolveWelcomeCues(locale: VoiceLocale, appName = DEFAULT_APP_NAME): VoiceCue[] {
  return welcomeScripts[locale].cues.map((cue) => ({
    ...cue,
    text: renderWelcomeText(cue.text, appName),
  }));
}

export function resolveWelcomeTranscript(locale: VoiceLocale, appName = DEFAULT_APP_NAME): string {
  return resolveWelcomeCues(locale, appName)
    .map((cue) => cue.text)
    .join(" ");
}
