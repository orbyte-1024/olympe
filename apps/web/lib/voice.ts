"use client";

export type VoiceSource = { kind: "audio"; url: string } | { kind: "speech" } | { kind: "none" };

/**
 * Chaîne de repli de la bienvenue : ElevenLabs (/api/tts), puis le mp3 pré-généré de public/audio,
 * puis la synthèse vocale du navigateur. Aucune lecture automatique : seulement à la demande.
 */
export async function resolveWelcomeAudio(text: string): Promise<VoiceSource> {
  try {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (response.ok && response.headers.get("content-type")?.includes("audio")) {
      const blob = await response.blob();
      if (blob.size > 0) return { kind: "audio", url: URL.createObjectURL(blob) };
    }
  } catch {
    // Route absente ou réseau coupé : on essaie le fichier local.
  }

  try {
    const response = await fetch("/audio/welcome.mp3", { cache: "force-cache" });
    if (response.ok) {
      const blob = await response.blob();
      if (blob.size > 0) return { kind: "audio", url: URL.createObjectURL(blob) };
    }
  } catch {
    // Pas de mp3 : la synthèse vocale prend le relais.
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) return { kind: "speech" };
  return { kind: "none" };
}

export function cueIndexAt(elapsed: number, duration: number, count: number) {
  if (count <= 0) return 0;
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  const ratio = Math.min(0.999, Math.max(0, elapsed / duration));
  return Math.min(count - 1, Math.floor(ratio * count));
}
