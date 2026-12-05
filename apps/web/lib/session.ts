import { headers } from "next/headers";
import { getAuth, type AuthSession } from "./auth";

/** Typed failure for server code that must reject anonymous or expired sessions. */
export class UnauthorizedError extends Error {
  readonly code = "UNAUTHORIZED";

  constructor() {
    super("A signed-in session is required.");
    this.name = "UnauthorizedError";
  }
}

export async function getSession(): Promise<AuthSession> {
  return getAuth().api.getSession({ headers: await headers() });
}

/** Returns the session or throws `UnauthorizedError`, never redirects. */
export async function requireSession(): Promise<NonNullable<AuthSession>> {
  const session = await getSession();
  if (!session) throw new UnauthorizedError();
  return session;
}
