import { readingPreferencesSchema, type MeResponse, type ReadingPreferences } from "@olympe/contracts";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { accessibilityProfiles } from "../db/schema";
import { getAuth } from "./auth";

/** The signed-in user for an API request (cookie on web, bearer token on mobile), or null. */
export async function sessionUser(request: Request) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  return session?.user ?? null;
}

const readingColumns = {
  textSize: accessibilityProfiles.textSize,
  contrast: accessibilityProfiles.contrast,
  reduceMotion: accessibilityProfiles.reduceMotion,
  dyslexiaFont: accessibilityProfiles.dyslexiaFont,
  palette: accessibilityProfiles.palette,
};

export async function loadPreferences(userId: string): Promise<ReadingPreferences | null> {
  const [row] = await db().select(readingColumns).from(accessibilityProfiles).where(eq(accessibilityProfiles.userId, userId)).limit(1);
  return row ?? null;
}

/** Upserts only the reading columns: the health-related profile columns are never written here. */
export async function savePreferences(userId: string, preferences: ReadingPreferences) {
  const values = readingPreferencesSchema.parse(preferences);
  const [row] = await db()
    .insert(accessibilityProfiles)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: accessibilityProfiles.userId, set: values })
    .returning(readingColumns);
  return row;
}

export function meBody(user: { id: string; name: string; email: string; isAnonymous?: boolean | null }, preferences: ReadingPreferences | null): MeResponse {
  return { user: { id: user.id, name: user.name, email: user.email, isAnonymous: user.isAnonymous === true }, preferences };
}
