import "./env";
import { sql } from "drizzle-orm";
import { closeDb, db } from "./client";

async function main() {
  await db().execute(sql`select 1`);
  console.info("Database reachable");
}

main()
  .catch((error: unknown) => {
    console.error("Database unreachable:", error);
    process.exitCode = 1;
  })
  .finally(closeDb);
