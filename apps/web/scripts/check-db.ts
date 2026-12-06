import { sql } from "drizzle-orm";
import { closeDb, db } from "../db/client";

async function main() {
  const database = db();
  await database.execute(sql`select 1`);
  const migration = await database.execute(sql`select to_regclass('public.rateLimits') as table_name`);
  const rateLimitsTable = (migration.rows?.[0]?.table_name as string | null) ?? null;
  console.log(JSON.stringify({ ok: true, database: "reachable", rateLimits: rateLimitsTable !== null }, null, 2));
  await closeDb();
}

main().catch((error) => {
  console.error(JSON.stringify({ ok: false, error: String(error) }, null, 2));
  process.exit(1);
});
