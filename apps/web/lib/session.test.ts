import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-test": "request" })),
}));
const getSessionMock = vi.hoisted(() => vi.fn());
vi.mock("./auth", () => ({
  getAuth: () => ({ api: { getSession: getSessionMock } }),
}));

import { headers } from "next/headers";
import { getSession, requireSession, UnauthorizedError } from "./session";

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
