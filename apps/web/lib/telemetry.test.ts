import "../db/env";
import { and, eq, gte } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { closeDb, db } from "../db/client";
import { telemetryLogs } from "../db/schema";
import { storeTelemetry, TELEMETRY_RETENTION_DAYS } from "./telemetry";

describe.skipIf(!process.env.DATABASE_URL)("telemetry storage", () => {
  const name = `test.retention_${Date.now()}`;

  afterAll(async () => {
    await db().delete(telemetryLogs).where(eq(telemetryLogs.name, name));
    await closeDb();
  });

  it("stores events without identifiers and purges rows past the retention period", async () => {
    const old = new Date(Date.now() - (TELEMETRY_RETENTION_DAYS + 1) * 86_400_000);
    await db().insert(telemetryLogs).values({ name, occurredAt: old, receivedAt: old });

    await storeTelemetry([{ name, at: Date.now(), props: { auto: true } }]);

    const rows = await db().select().from(telemetryLogs).where(eq(telemetryLogs.name, name));
    expect(rows).toHaveLength(1);
    expect(Object.keys(rows[0]!).sort()).toEqual(["id", "name", "occurredAt", "props", "receivedAt"]);
    expect(rows[0]!.props).toEqual({ auto: true });
    const recent = await db()
      .select()
      .from(telemetryLogs)
      .where(and(eq(telemetryLogs.name, name), gte(telemetryLogs.receivedAt, new Date(Date.now() - 60_000))));
    expect(recent).toHaveLength(1);
  }, 30_000);
});
