import { sql } from "drizzle-orm";
import { db } from "../../../../db/client";

export const dynamic = "force-dynamic";

function sanitizedError(error: unknown) {
  return String(error).replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, "[redacted]");
}

export async function GET(request: Request) {
  const secret = process.env.HEALTH_CHECK_SECRET;
  if (!secret || request.headers.get("x-health-secret") !== secret) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const database = db();
    await database.execute(sql`select 1`);
    const migration = await database.execute(sql`select to_regclass('public.rateLimits') as table_name`);
    const rateLimitsTable = (migration.rows?.[0]?.table_name as string | null) ?? null;

    return Response.json({
      ok: true,
      database: "reachable",
      migrations: {
        rateLimits: rateLimitsTable !== null,
      },
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        database: "unreachable",
        error: sanitizedError(error),
      },
      { status: 500 },
    );
  }
}
