import type { AssistantAction, AssistantResponse } from '@olympe/contracts';

import { localCommands, type LocalModel } from './local-llm-core';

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

/** Hestia: answers on the phone, with no network: the local model when installed, else the shared fr, mg and en parser. */
export async function answerOnDevice(message: string, locale: Locale, model: LocalModel | null = null): Promise<HermesAnswer> {
  const actions = await localCommands(message, model);
  return { reply: actions.length ? REPLIES[locale].done : REPLIES[locale].unknown, actions, source: 'device' };
}

/** Asks the server when online; offline, or when the server cannot answer, the phone answers. */
export async function askHermes(
  message: string,
  locale: Locale,
  online: boolean,
  ask: (body: { message: string; locale: Locale }) => Promise<AssistantResponse>,
  /** Loaded only when the phone answers, so an online request never pays for the model. */
  localModel: () => Promise<LocalModel | null> = async () => null,
): Promise<HermesAnswer> {
  const onDevice = async () => answerOnDevice(message, locale, await localModel().catch(() => null));
  if (!online) return onDevice();
  try {
    return await ask({ message, locale });
  } catch {
    return onDevice();
  }
}

const SIZES: TextSize[] = ['s', 'm', 'l'];

/** One text size up or down, staying within small and large. */
export function stepTextSize(size: TextSize, step: 1 | -1): TextSize {
  const index = Math.min(SIZES.length - 1, Math.max(0, SIZES.indexOf(size) + step));
  return SIZES[index] ?? size;
}
