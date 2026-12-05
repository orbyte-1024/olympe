import "../db/env";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { closeDb, db } from "../db/client";
import { accessibilityProfiles, users } from "../db/schema";
import { loadPreferences, savePreferences } from "./me";

describe.skipIf(!process.env.DATABASE_URL)("reading preferences storage", () => {
  const id = randomUUID();

  afterAll(async () => {
    await db().delete(users).where(eq(users.id, id));
    await closeDb();
  });

  it("creates, then updates, only the reading columns", async () => {
    await db().insert(users).values({ id, name: "Test Learner", email: `${id}@example.invalid` });
    expect(await loadPreferences(id)).toBeNull();

    const first = { textSize: "l", contrast: true, reduceMotion: false, dyslexiaFont: false, palette: "neutral" } as const;
    expect(await savePreferences(id, first)).toEqual(first);
    const second = { ...first, dyslexiaFont: true, palette: "tritanopia" } as const;
    await savePreferences(id, second);
    expect(await loadPreferences(id)).toEqual(second);

    const [row] = await db().select().from(accessibilityProfiles).where(eq(accessibilityProfiles.userId, id));
    expect(row).toMatchObject({ vision: "none", hearing: "none", motor: "none", cognitive: "none" });
  }, 30_000);
});
