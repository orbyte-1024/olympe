import { NextResponse } from "next/server";

// Rotation de clés ElevenLabs : chaque requête démarre sur la clé suivante, et une clé qui
// refuse (401/403/429/5xx) passe la main à la suivante. Aucune clé dans le code.
const MAX_CHARS = 900;
let cursor = 0;

function apiKeys() {
  return (process.env.ELEVENLABS_API_KEYS ?? "")
    .split(",")
    .map((key) => key.trim())
    .filter(Boolean);
}

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof payload?.text === "string" ? payload.text.trim() : "";

  if (text.length === 0 || text.length > MAX_CHARS) {
    return NextResponse.json({ error: "invalid_text" }, { status: 400 });
  }

  const keys = apiKeys();
  if (keys.length === 0) {
    return NextResponse.json({ error: "tts_unconfigured" }, { status: 503 });
  }

  const voice = process.env.ELEVENLABS_VOICE_ID ?? "21m00Tcm4TlvDq8ikWAM";
  const model = process.env.ELEVENLABS_MODEL_ID ?? "eleven_multilingual_v2";
  const start = cursor % keys.length;
  cursor = (cursor + 1) % keys.length;

  for (let attempt = 0; attempt < keys.length; attempt += 1) {
    const key = keys[(start + attempt) % keys.length];
    if (!key) continue;

    const upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify({
          text,
          model_id: model,
          voice_settings: { stability: 0.45, similarity_boost: 0.75, style: 0.1, use_speaker_boost: true },
        }),
        cache: "no-store",
      },
    ).catch(() => null);

    if (upstream?.ok && upstream.body) {
      return new Response(upstream.body, {
        status: 200,
        headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=86400" },
      });
    }
  }

  return NextResponse.json({ error: "tts_unavailable" }, { status: 502 });
}
