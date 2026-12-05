import type { ApiClient, ApiLocale } from "@olympe/contracts";

// The assistant accepts 1000 characters per message, prompt included.
export const MAX_SELECTION = 900;

export type Simplified = { text: string; source: "ai" | "local"; truncated: boolean };

/** Sends only the passage the user selected; any failure falls back to a local shortening. */
export async function simplifySelection(selection: string, locale: ApiLocale, client: Pick<ApiClient, "assistant">): Promise<Simplified> {
  const clean = selection.replace(/\s+/g, " ").trim();
  const passage = clean.slice(0, MAX_SELECTION);
  const truncated = clean.length > MAX_SELECTION;
  try {
    // The locale sent with the request sets the language of the answer.
    const response = await client.assistant({ message: `Simplify this text:\n${passage}`, locale });
    // A "fallback" answer means the AI was unavailable: its reply is a status message, not a simplification.
    if (response.source === "ai" && response.reply.trim()) return { text: response.reply.trim(), source: "ai", truncated };
  } catch {
    // Offline, timeout, rate limit or missing permission: the local version still helps.
  }
  return { text: shortenLocally(passage), source: "local", truncated };
}

/** Offline fallback: drops asides in brackets and keeps the leading sentences, about half the text. */
export function shortenLocally(text: string): string {
  const plain = text.replace(/\s*[([][^)\]]*[)\]]/g, "").replace(/\s+/g, " ").trim();
  const sentences = plain.split(/(?<=[.!?;])\s+/);
  const kept: string[] = [];
  for (const sentence of sentences) {
    if (kept.length > 0 && kept.join(" ").length + sentence.length > plain.length / 2) break;
    kept.push(sentence);
  }
  return kept.join(" ");
}
