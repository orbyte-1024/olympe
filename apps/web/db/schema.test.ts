import "./env";
import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { closeDb, db } from "./client";
import { accessibilityProfiles, atlasProgress, users } from "./schema";

// Runs in CI (DATABASE_URL points at the postgres service) and locally with .env.local.
const hasDatabase = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDatabase)("database schema", () => {
  const ids: string[] = [];

  async function makeUser() {
    const id = randomUUID();
    ids.push(id);
    await db().insert(users).values({ id, name: "Test Learner", email: `${id}@example.invalid` });
    return id;
  }

  afterAll(async () => {
    for (const id of ids) await db().delete(users).where(eq(users.id, id));
    await closeDb();
  });

  it("rejects an unknown locale", async () => {
    const id = await makeUser();
    await expect(
      db().execute(sql`insert into accessibility_profiles (user_id, locale) values (${id}, 'xx')`),
    ).rejects.toThrow();
  });

  it("rejects a second progress row for the same learner", async () => {
    const id = await makeUser();
    await db().insert(atlasProgress).values({ userId: id });
    await expect(db().insert(atlasProgress).values({ userId: id })).rejects.toThrow();
  });

  it("rejects negative xp", async () => {
    const id = await makeUser();
    await expect(db().insert(atlasProgress).values({ userId: id, xp: -1 })).rejects.toThrow();
  });

  it("deletes profile and progress with the user", async () => {
    const id = await makeUser();
    await db().insert(accessibilityProfiles).values({ userId: id });
    await db().insert(atlasProgress).values({ userId: id });

    await db().delete(users).where(eq(users.id, id));

    const profiles = await db().select().from(accessibilityProfiles).where(eq(accessibilityProfiles.userId, id));
    const progress = await db().select().from(atlasProgress).where(eq(atlasProgress.userId, id));
    expect(profiles).toHaveLength(0);
    expect(progress).toHaveLength(0);
  });
});
