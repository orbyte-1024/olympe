import type { TelemetryEvent } from "@olympe/contracts";
import { lt } from "drizzle-orm";
import { db } from "../db/client";
import { telemetryLogs } from "../db/schema";

/** Product events are kept 90 days, then deleted (see the privacy page). */
export const TELEMETRY_RETENTION_DAYS = 90;

/**
 * Stores a validated batch. Rows hold the event name, its time and its small props only:
 * no IP, user agent, account or session, so a row cannot be tied back to a person.
 * Expired rows are purged on the same call, which keeps retention without a scheduled job.
 */
export async function storeTelemetry(events: TelemetryEvent[], now = new Date()) {
  const database = db();
  await database.insert(telemetryLogs).values(
    events.map((event) => ({ name: event.name, occurredAt: new Date(event.at), props: event.props ?? null })),
  );
  const cutoff = new Date(now.getTime() - TELEMETRY_RETENTION_DAYS * 86_400_000);
  await database.delete(telemetryLogs).where(lt(telemetryLogs.receivedAt, cutoff));
}
