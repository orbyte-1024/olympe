import { NextResponse } from "next/server";
import { ElevenLabsClient, ElevenLabsError } from "@/lib/voice/elevenlabs-client";

const MAX_CHARS = 900;
let client: ElevenLabsClient | undefined;

function getClient() {
  client ??= ElevenLabsClient.fromEnv();
  return client;
}

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof payload?.text === "string" ? payload.text.trim() : "";

  if (text.length === 0 || text.length > MAX_CHARS) {
    return NextResponse.json({ error: "invalid_text" }, { status: 400 });
  }

  try {
    const audio = await getClient().synthesize(text);
    return new Response(audio, {
      status: 200,
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=86400" },
    });
  } catch (error) {
    if (error instanceof ElevenLabsError && error.code === "no_keys") {
      return NextResponse.json({ error: "tts_unconfigured" }, { status: 503 });
    }
    return NextResponse.json({ error: "tts_unavailable" }, { status: 502 });
  }
}
