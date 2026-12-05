import { telemetryBatchSchema } from "@olympe/contracts";
import { invalidRequest, rateLimited, withRequest } from "../../../lib/api/http";
import { limitRequest } from "../../../lib/assistant/rate-limit";
import { storeTelemetry } from "../../../lib/telemetry";

export const POST = withRequest(async (request) => {
  const retryAfter = limitRequest(request, "telemetry");
  if (retryAfter !== null) {
    return rateLimited(retryAfter);
  }

  const parsed = telemetryBatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidRequest(parsed.error);

  try {
    await storeTelemetry(parsed.data.events);
  } catch (error) {
    // Telemetry must never break the app: the batch is dropped, the failure is logged.
    console.error(JSON.stringify({ event: "telemetry.store_failed", count: parsed.data.events.length, error: String(error) }));
  }
  return Response.json({ accepted: parsed.data.events.length });
});
