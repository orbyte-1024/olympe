import "./env";
import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { migrate as migrateNeon } from "drizzle-orm/neon-serverless/migrator";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { fileURLToPath } from "node:url";
import { Pool as PgPool } from "pg";
import { isNeonUrl } from "./client";

// drizzle-kit migrate only speaks TCP on 5432; this runs the same SQL files over the app's
// drivers. Migrations need a direct connection: Neon's pooled URL drops session state.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local first.");
const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));

async function main(connectionString: string) {
  if (isNeonUrl(connectionString)) {
    const pool = new NeonPool({ connectionString });
    try {
      await migrateNeon(drizzleNeon(pool), { migrationsFolder });
    } finally {
      await pool.end();
    }
  } else {
    const pool = new PgPool({ connectionString });
    try {
      await migratePg(drizzlePg(pool), { migrationsFolder });
    } finally {
      await pool.end();
    }
  }
  console.info("Migrations applied");
}

main(url).catch((error: unknown) => {
  console.error("Migration failed:", error);
  process.exitCode = 1;
});
