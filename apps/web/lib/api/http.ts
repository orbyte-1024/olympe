import type { ApiErrorBody } from "@olympe/contracts";
import type { z } from "zod";

/** JSON error in the shared envelope: a stable code, field paths, never a message or a stack. */
export function apiError(status: number, error: string, init: ResponseInit & { issues?: ApiErrorBody["issues"] } = {}) {
  const { issues, ...rest } = init;
  const body: ApiErrorBody = issues ? { error, issues } : { error };
  return Response.json(body, { ...rest, status });
}

/** 400 listing which fields failed, by path and Zod code only (no user input echoed back). */
export function invalidRequest(error: z.ZodError) {
  return apiError(400, "invalid_request", {
    issues: error.issues.map((issue) => ({ path: issue.path.join("."), code: issue.code })),
  });
}

export const unauthorized = () => apiError(401, "unauthorized");

export const rateLimited = (retryAfter: number) =>
  apiError(429, "rate_limited", { headers: { "Retry-After": String(retryAfter) } });

/**
 * Wraps a route handler: tags the response with `X-Request-Id` (reusing Vercel's id when
 * present) and logs one JSON line per request, without bodies, headers or identities.
 */
export function withRequest<Args extends unknown[]>(handler: (request: Request, ...args: Args) => Promise<Response> | Response) {
  return async (request: Request, ...args: Args) => {
    const requestId = request.headers.get("x-vercel-id") ?? crypto.randomUUID();
    const started = Date.now();
    let response: Response;
    try {
      response = await handler(request, ...args);
    } catch (error) {
      console.error(JSON.stringify({ event: "api.error", requestId, path: new URL(request.url).pathname, error: String(error) }));
      response = apiError(500, "internal_error");
    }
    response.headers.set("X-Request-Id", requestId);
    console.info(
      JSON.stringify({
        event: "api.request",
        requestId,
        method: request.method,
        path: new URL(request.url).pathname,
        status: response.status,
        ms: Date.now() - started,
      }),
    );
    return response;
  };
}
