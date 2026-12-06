import { toNextJsHandler } from "better-auth/next-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { getAuth } = await import("@/lib/auth");
  try {
    return await toNextJsHandler(getAuth()).GET(request);
  } catch (error) {
    console.error(JSON.stringify({ event: "auth.error", method: "GET", path: new URL(request.url).pathname, error: String(error) }));
    throw error;
  }
}

export async function POST(request: Request) {
  const { getAuth } = await import("@/lib/auth");
  try {
    return await toNextJsHandler(getAuth()).POST(request);
  } catch (error) {
    console.error(JSON.stringify({ event: "auth.error", method: "POST", path: new URL(request.url).pathname, error: String(error) }));
    throw error;
  }
}
