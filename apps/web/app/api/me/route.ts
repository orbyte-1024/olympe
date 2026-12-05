import { unauthorized, withRequest } from "../../../lib/api/http";
import { loadPreferences, meBody, sessionUser } from "../../../lib/me";

export const dynamic = "force-dynamic";

export const GET = withRequest(async (request) => {
  const user = await sessionUser(request);
  if (!user) return unauthorized();
  return Response.json(meBody(user, await loadPreferences(user.id)));
});
