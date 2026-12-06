import { atlasProgressSyncBatchSchema } from "@olympe/contracts";
import { invalidRequest, rateLimited, unauthorized, withRequest } from "../../../../../lib/api/http";
import { limitRequest } from "../../../../../lib/assistant/rate-limit";
import { syncAtlasProgress } from "../../../../../lib/atlas-sync";
import { sessionUser } from "../../../../../lib/me";

export const dynamic = "force-dynamic";

export const POST = withRequest(async (request) => {
  const retryAfter = limitRequest(request, "atlas-sync");
  if (retryAfter !== null) return rateLimited(retryAfter);
  // Session first: an anonymous caller learns nothing about the expected body.
  const user = await sessionUser(request);
  if (!user) return unauthorized();
  const parsed = atlasProgressSyncBatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidRequest(parsed.error);
  return Response.json(await syncAtlasProgress(user.id, parsed.data));
});
