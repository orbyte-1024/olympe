import { telemetryBatchSchema } from "@olympe/contracts";
import { NextResponse } from "next/server";
import { clientKey, rateLimit } from "../../../lib/assistant/rate-limit";

export async function POST(request: Request) {
  const retryAfter = rateLimit(`telemetry:${clientKey(request)}`);
  if (retryAfter !== null) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": String(retryAfter) } });
  }

  const parsed = telemetryBatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  // shortcut: events go to the server log only; send them to a store once someone reads them.
  console.info(JSON.stringify({ event: "telemetry.batch", count: parsed.data.events.length, names: parsed.data.events.map((e) => e.name) }));
  return NextResponse.json({ accepted: parsed.data.events.length });
}
