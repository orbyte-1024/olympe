import { parseCommands } from '@inclusion-kit/ai/commands';
import type { AssistantAction, AssistantResponse } from '@olympe/contracts';

export type Locale = 'fr' | 'mg' | 'en';
export type TextSize = 's' | 'm' | 'l';

/** Where the answer came from: the server's AI, the server's text-only fallback, or this phone (Hestia). */
export type HermesSource = AssistantResponse['source'] | 'device';
export type HermesAnswer = { reply: string; actions: AssistantAction[]; source: HermesSource };

const REPLIES: Record<Locale, { done: string; unknown: string }> = {
  fr: {
    done: 'C’est fait.',
    unknown: 'Hors ligne, je comprends seulement : changer de langue, agrandir ou réduire le texte, lire ou arrêter la lecture.',
  },
  mg: {
    done: 'Vita.',
    unknown: 'Tsy misy tambajotra: ny fanovana fiteny, ny fanalehibiazana na fanakelezana ny soratra, ny famakiana na fampijanonana ihany no azoko.',
  },
  en: {
    done: 'Done.',
    unknown: 'Offline, I only understand: change the language, make the text bigger or smaller, read aloud or stop reading.',
  },
};

/** Hestia: answers on the phone, with no network, from the shared fr, mg and en command parser. */
export function answerOnDevice(message: string, locale: Locale): HermesAnswer {
  const actions = parseCommands(message);
  return { reply: actions.length ? REPLIES[locale].done : REPLIES[locale].unknown, actions, source: 'device' };
}

/** Asks the server when online; offline, or when the server cannot answer, the phone answers. */
export async function askHermes(
  message: string,
  locale: Locale,
  online: boolean,
  ask: (body: { message: string; locale: Locale }) => Promise<AssistantResponse>,
): Promise<HermesAnswer> {
  if (!online) return answerOnDevice(message, locale);
  try {
    return await ask({ message, locale });
  } catch {
    return answerOnDevice(message, locale);
  }
}

const SIZES: TextSize[] = ['s', 'm', 'l'];

/** One text size up or down, staying within small and large. */
export function stepTextSize(size: TextSize, step: 1 | -1): TextSize {
  const index = Math.min(SIZES.length - 1, Math.max(0, SIZES.indexOf(size) + step));
  return SIZES[index] ?? size;
}
