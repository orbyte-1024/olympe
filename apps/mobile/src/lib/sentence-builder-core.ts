import { ApiError, type ComposeRequest, type ComposeResponse } from '@olympe/contracts';

import type { Locale } from './hermes-core';

export type Proposal =
  | { status: 'ok'; sentence: string }
  | { status: 'offline' }
  | { status: 'rate_limited' }
  | { status: 'failed' };

/** Asks the server for a sentence. Offline, it does not call: the user writes the sentence instead. */
export async function proposeSentence(
  words: string,
  locale: Locale,
  online: boolean,
  compose: (body: ComposeRequest) => Promise<ComposeResponse>,
): Promise<Proposal> {
  if (!online) return { status: 'offline' };
  try {
    const { sentence } = await compose({ words: words.trim(), locale });
    return { status: 'ok', sentence };
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'offline') return { status: 'offline' };
    if (error instanceof ApiError && error.kind === 'rate_limited') return { status: 'rate_limited' };
    return { status: 'failed' };
  }
}

/** True when the phone has a voice for `locale` (voice languages look like "fr-FR" or "mg_MG"). */
export function hasVoiceFor(voices: readonly { language: string }[], locale: Locale): boolean {
  return voices.some((voice) => voice.language.toLowerCase().split(/[-_]/)[0] === locale);
}
