import { apiError, withRequest } from "@/lib/api/http";
import { ElevenLabsClient, ElevenLabsError } from "@/lib/voice/elevenlabs-client";

const MAX_CHARS = 900;
let client: ElevenLabsClient | undefined;

function getClient() {
  client ??= ElevenLabsClient.fromEnv();
  return client;
}

export const POST = withRequest(async (request) => {
  const payload = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof payload?.text === "string" ? payload.text.trim() : "";

  if (text.length === 0 || text.length > MAX_CHARS) {
    return apiError(400, "invalid_text");
  }

  try {
    const audio = await getClient().synthesize(text);
    return new Response(audio, {
      status: 200,
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=86400" },
    });
  } catch (error) {
    if (error instanceof ElevenLabsError && error.code === "no_keys") {
      return apiError(503, "tts_unconfigured");
    }
    return apiError(502, "tts_unavailable");
  }
});
