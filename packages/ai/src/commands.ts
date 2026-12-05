// Deterministic accessibility commands in French, Malagasy and English.
// Used when no AI provider answers (web text-only fallback, offline mobile).

export type Locale = "fr" | "mg" | "en";

export type Command =
  | { type: "set_language"; locale: Locale }
  | { type: "change_text_size"; step: 1 | -1 }
  | { type: "read_page" }
  | { type: "stop_reading" };

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, " ");

const LANGUAGES: [Locale, RegExp][] = [
  ["mg", /\b(malgache|malagasy|malgasy)\b/],
  ["fr", /\b(francais|french|frantsay)\b/],
  ["en", /\b(anglais|english|anglisy)\b/],
];

const TEXT = String.raw`(texte|police|ecriture|caracteres|lettres|text|font|letters|soratra)`;
const BIGGER = new RegExp(
  String.raw`\b(agrandi\w*|grossi\w*|augmente\w*|plus (gros|grand)|bigger|larger|increase|enlarge|zoom|lehibe|alehibe|hanalehibe|ampitomboy)\b.*\b${TEXT}\b|\b${TEXT}\b.*\b(plus (gros|grand)|bigger|larger|lehibe)\b`,
);
const SMALLER = new RegExp(
  String.raw`\b(redui\w*|diminue\w*|plus petit|smaller|decrease|shrink|kely|hakely|ahenao)\b.*\b${TEXT}\b|\b${TEXT}\b.*\b(plus petit|smaller|kely)\b`,
);
const STOP = /\b(arrete\w*|stop|stoppe|tais[- ]toi|silence|ajanony|atsaharo|mangina)\b/;
const READ = /\b(lis|lire|lecture|read|vakio|vakiana|vakiao)\b/;

/** Commands found in a free-text request, in a stable order. Unknown requests return []. */
export function parseCommands(input: string): Command[] {
  const text = normalize(input);
  const commands: Command[] = [];

  // "lire en malgache" asks for a language too, so languages are checked independently.
  const language = LANGUAGES.find(([, pattern]) => pattern.test(text));
  if (language) commands.push({ type: "set_language", locale: language[0] });

  if (BIGGER.test(text)) commands.push({ type: "change_text_size", step: 1 });
  else if (SMALLER.test(text)) commands.push({ type: "change_text_size", step: -1 });

  if (STOP.test(text)) commands.push({ type: "stop_reading" });
  else if (READ.test(text)) commands.push({ type: "read_page" });

  return commands;
}
