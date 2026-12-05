import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const request = new Request("https://olympe.example/apk");

describe("GET /apk", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("redirects to the current APK without letting browsers cache the redirect", () => {
    vi.stubEnv("APK_URL", "https://cdn.example/olympe.apk");
    const response = GET(request);
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://cdn.example/olympe.apk");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it.each(["", "not a url", "http://cdn.example/olympe.apk", "javascript:alert(1)"])(
    "sends people to the download page when APK_URL is %j",
    (value) => {
      vi.stubEnv("APK_URL", value);
      expect(GET(request).headers.get("location")).toBe("https://olympe.example/download");
    },
  );
});
