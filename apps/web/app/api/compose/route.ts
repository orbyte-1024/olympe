import { ai } from "@/lib/ai";
import { limitRequest } from "@/lib/assistant/rate-limit";
import { handleCompose } from "@/lib/compose/handle";
import { rateLimited, withRequest } from "@/lib/api/http";

export const POST = withRequest(async (request) => {
  const retryAfter = limitRequest(request, "compose");
  if (retryAfter !== null) return rateLimited(retryAfter);

  const body = await request.json().catch(() => null);
  try {
    const { status, body: payload } = await handleCompose(body, ai.generate, request.signal);
    return Response.json(payload, { status });
  } catch {
    // Only reached when the client went away: nobody reads this response.
    return new Response(null, { status: 499 });
  }
});
