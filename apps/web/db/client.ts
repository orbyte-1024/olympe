import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool as PgPool } from "pg";
import * as schema from "./schema";

type Database = ReturnType<typeof drizzlePg<typeof schema>>;

let pool: NeonPool | PgPool | undefined;
let database: Database | undefined;

/** Neon is reached over WebSocket on port 443, which networks that block 5432 still allow. */
export function isNeonUrl(url: string) {
  return new URL(url).hostname.endsWith(".neon.tech");
}

/** Server-only Drizzle client. The pool is created on first use and reused. */
export function db(): Database {
  if (database) return database;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local first.");

  // Serverless instances freeze between requests: close idle clients quickly.
  const options = { connectionString: url, max: 5, idleTimeoutMillis: 10_000 };
  if (isNeonUrl(url)) {
    const neonPool = new NeonPool(options);
    pool = neonPool;
    // Both drivers expose the same Postgres query builder; only the transport differs.
    database = drizzleNeon(neonPool, { schema }) as unknown as Database;
  } else {
    const pgPool = new PgPool(options);
    pool = pgPool;
    database = drizzlePg(pgPool, { schema });
  }
  return database;
}

/** Releases the connection so CLI scripts and tests can exit. */
export async function closeDb() {
  await pool?.end();
  pool = undefined;
  database = undefined;
}
