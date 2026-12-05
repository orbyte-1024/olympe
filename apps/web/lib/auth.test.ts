import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("auth initialization", () => {
  it("does not require a database URL while Next.js imports the auth route", async () => {
    vi.stubEnv("DATABASE_URL", "");

    await expect(import("./auth")).resolves.toHaveProperty("getAuth");
  }, 20_000);
});
