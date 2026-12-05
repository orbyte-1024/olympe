import { NextResponse } from "next/server";
import { apkUrl } from "../../lib/apk";

// Stable address encoded in the QR code. 302, not 301: browsers would cache a permanent
// redirect and keep downloading an old APK after the storage URL changes.
export function GET(request: Request) {
  const target = apkUrl();
  const response = NextResponse.redirect(target ?? new URL("/download", request.url), 302);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
