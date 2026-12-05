import "server-only";
import { NextResponse } from "next/server";
import { createTranscriberFromEnv } from "@inclusion-kit/ai";
import { clientKey, rateLimit } from "@/lib/assistant/rate-limit";
import { handleTranscription } from "@/lib/voice/stt";

// One transcriber per server process so GROQ_API_KEYS rotation and cooldowns persist across requests.
const transcriber = createTranscriberFromEnv();

export async function POST(request: Request) {
  const retryAfter = rateLimit(`stt:${clientKey(request)}`);
  if (retryAfter !== null) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": String(retryAfter) } });
  }
  return handleTranscription(request, transcriber.transcribe);
}
