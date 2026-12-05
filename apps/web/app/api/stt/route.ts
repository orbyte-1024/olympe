import "server-only";
import { createTranscriberFromEnv } from "@inclusion-kit/ai";
import { clientKey, rateLimit } from "@/lib/assistant/rate-limit";
import { rateLimited, withRequest } from "@/lib/api/http";
import { handleTranscription } from "@/lib/voice/stt";

// One transcriber per server process so GROQ_API_KEYS rotation and cooldowns persist across requests.
const transcriber = createTranscriberFromEnv();

export const POST = withRequest(async (request) => {
  const retryAfter = rateLimit(`stt:${clientKey(request)}`);
  if (retryAfter !== null) {
    return rateLimited(retryAfter);
  }
  return handleTranscription(request, transcriber.transcribe);
});
