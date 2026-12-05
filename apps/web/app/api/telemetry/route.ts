import { telemetryBatchSchema } from "@olympe/contracts";
import { invalidRequest, rateLimited, withRequest } from "../../../lib/api/http";
import { clientKey, rateLimit } from "../../../lib/assistant/rate-limit";

export const POST = withRequest(async (request) => {
  const retryAfter = rateLimit(`telemetry:${clientKey(request)}`);
  if (retryAfter !== null) {
    return rateLimited(retryAfter);
  }

  const parsed = telemetryBatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidRequest(parsed.error);

  // shortcut: events go to the server log only; send them to a store once someone reads them.
  console.info(JSON.stringify({ event: "telemetry.batch", count: parsed.data.events.length, names: parsed.data.events.map((e) => e.name) }));
  return Response.json({ accepted: parsed.data.events.length });
});
