import { rateLimited, unauthorized, withRequest } from "../../../../lib/api/http";
import { limitRequest } from "../../../../lib/assistant/rate-limit";
import { readAtlasProgress } from "../../../../lib/atlas-sync";
import { sessionUser } from "../../../../lib/me";

export const dynamic = "force-dynamic";

// shortcut: the contract's optional `sinceVersion` is ignored and the full snapshot is always
// returned; it is a few kilobytes per learner, so add deltas only if snapshots grow.
export const GET = withRequest(async (request) => {
  const retryAfter = limitRequest(request, "atlas-progress");
  if (retryAfter !== null) return rateLimited(retryAfter);
  const user = await sessionUser(request);
  if (!user) return unauthorized();
  return Response.json(await readAtlasProgress(user.id));
});
