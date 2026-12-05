import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-test": "request" })),
}));
vi.mock("./auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));

import { headers } from "next/headers";
import { auth } from "./auth";
import { getSession, requireSession, UnauthorizedError } from "./session";

const getSessionMock = vi.mocked(auth.api.getSession);

afterEach(() => {
  vi.resetAllMocks();
});

describe("server session helpers", () => {
  it("reads the session using the current request headers", async () => {
    getSessionMock.mockResolvedValue(null);

    await expect(getSession()).resolves.toBeNull();
    expect(headers).toHaveBeenCalledOnce();
    expect(getSessionMock).toHaveBeenCalledWith({
      headers: new Headers({ "x-test": "request" }),
    });
  });

  it("rejects a missing or expired session with a typed unauthorized error", async () => {
    getSessionMock.mockResolvedValue(null);

    await expect(requireSession()).rejects.toMatchObject({
      name: "UnauthorizedError",
      code: "UNAUTHORIZED",
    });
    await expect(requireSession()).rejects.toBeInstanceOf(UnauthorizedError);
  });
});
