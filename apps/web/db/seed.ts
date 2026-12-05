import "./env";
import { closeDb, db } from "./client";
import { accessibilityProfiles, atlasProgress, users } from "./schema";

// Reserved domain: no real person can own this address.
const DEMO_USER = { id: "demo-user", name: "Demo Learner", email: "demo@example.invalid" };

async function main() {
  const database = db();
  await database.insert(users).values(DEMO_USER).onConflictDoNothing();
  await database.insert(accessibilityProfiles).values({ userId: DEMO_USER.id }).onConflictDoNothing();
  await database.insert(atlasProgress).values({ userId: DEMO_USER.id }).onConflictDoNothing();
  console.info(`Seeded demo learner ${DEMO_USER.id}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(closeDb);
