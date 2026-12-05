import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

let pool: Pool | undefined;

/** Server-only Drizzle client. The pool is created on first use and reused. */
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local first.");

  pool ??= new Pool({ connectionString: url, max: 5 });
  return drizzle(pool, { schema });
}

/** Releases the connection so CLI scripts and tests can exit. */
export async function closeDb() {
  await pool?.end();
  pool = undefined;
}
