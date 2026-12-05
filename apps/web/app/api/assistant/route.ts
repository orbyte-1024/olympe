import { ai } from "@/lib/ai";
import { handleAssistant } from "@/lib/assistant/handle";
import { clientKey, rateLimit } from "@/lib/assistant/rate-limit";
import { rateLimited, withRequest } from "@/lib/api/http";

export const POST = withRequest(async (request) => {
  const retryAfter = rateLimit(clientKey(request));
  if (retryAfter !== null) {
    return rateLimited(retryAfter);
  }
  // Auth hook: guests are allowed by design (guest mode). Session checks plug in here with Better Auth (#14).

  const body = await request.json().catch(() => null);
  try {
    const { status, body: payload } = await handleAssistant(body, ai.generate, request.signal);
    return Response.json(payload, { status });
  } catch {
    // Only reached when the client went away: nobody reads this response.
    return new Response(null, { status: 499 });
  }
});
