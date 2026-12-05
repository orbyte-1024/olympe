import "server-only";
import { createTranscriberFromEnv } from "@inclusion-kit/ai";
import { limitRequest } from "@/lib/assistant/rate-limit";
import { rateLimited, withRequest } from "@/lib/api/http";
import { handleTranscription } from "@/lib/voice/stt";

// One transcriber per server process so GROQ_API_KEYS rotation and cooldowns persist across requests.
const transcriber = createTranscriberFromEnv();

export const POST = withRequest(async (request) => {
  const retryAfter = limitRequest(request, "stt");
  if (retryAfter !== null) {
    return rateLimited(retryAfter);
  }
  return handleTranscription(request, transcriber.transcribe);
});
