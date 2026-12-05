import { readingPreferencesSchema } from "@olympe/contracts";
import { invalidRequest, unauthorized, withRequest } from "../../../../lib/api/http";
import { savePreferences, sessionUser } from "../../../../lib/me";

export const dynamic = "force-dynamic";

export const PUT = withRequest(async (request) => {
  // Session first: an anonymous caller learns nothing about the expected body.
  const user = await sessionUser(request);
  if (!user) return unauthorized();
  const parsed = readingPreferencesSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidRequest(parsed.error);
  return Response.json(await savePreferences(user.id, parsed.data));
});
