import { toNextJsHandler } from "better-auth/next-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { getAuth } = await import("@/lib/auth");
  return toNextJsHandler(getAuth()).GET(request);
}

export async function POST(request: Request) {
  const { getAuth } = await import("@/lib/auth");
  return toNextJsHandler(getAuth()).POST(request);
}
