import { beforeEach, describe, expect, it, vi } from "vitest";

const me = vi.hoisted(() => ({
  sessionUser: vi.fn(),
  loadPreferences: vi.fn(),
  savePreferences: vi.fn(),
}));
vi.mock("../../../lib/me", async (original) => ({ ...(await original<typeof import("../../../lib/me")>()), ...me }));

const { GET } = await import("./route");
const { PUT } = await import("./preferences/route");

const user = { id: "u1", name: "Lova", email: "lova@example.invalid", isAnonymous: false };
const preferences = { textSize: "l", contrast: true, reduceMotion: false, dyslexiaFont: true, palette: "neutral" };
const put = (body: unknown) =>
  new Request("http://localhost/api/me/preferences", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "info").mockImplementation(() => {});
});

describe("GET /api/me", () => {
  it("answers 401 without a session and never reads user data", async () => {
    me.sessionUser.mockResolvedValue(null);
    const response = await GET(new Request("http://localhost/api/me"));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
    expect(me.loadPreferences).not.toHaveBeenCalled();
  });

  it("returns the user and the saved reading preferences, with a request id", async () => {
    me.sessionUser.mockResolvedValue(user);
    me.loadPreferences.mockResolvedValue(preferences);
    const response = await GET(new Request("http://localhost/api/me"));
    expect(response.status).toBe(200);
    expect(response.headers.get("X-Request-Id")).toBeTruthy();
    expect(await response.json()).toEqual({ user, preferences });
  });
});

describe("PUT /api/me/preferences", () => {
  it("answers 401 without a session and never writes", async () => {
    me.sessionUser.mockResolvedValue(null);
    expect((await PUT(put(preferences))).status).toBe(401);
    expect(me.savePreferences).not.toHaveBeenCalled();
  });

  it("saves valid reading preferences", async () => {
    me.sessionUser.mockResolvedValue(user);
    me.savePreferences.mockResolvedValue(preferences);
    const response = await PUT(put(preferences));
    expect(response.status).toBe(200);
    expect(me.savePreferences).toHaveBeenCalledWith("u1", preferences);
  });

  it("refuses invalid fields with their paths and no stack", async () => {
    me.sessionUser.mockResolvedValue(user);
    const response = await PUT(put({ ...preferences, textSize: "xl" }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_request", issues: [{ path: "textSize", code: "invalid_value" }] });
    expect(me.savePreferences).not.toHaveBeenCalled();
  });

  it("refuses health-related profile fields", async () => {
    me.sessionUser.mockResolvedValue(user);
    const response = await PUT(put({ ...preferences, vision: "blind" }));
    expect(response.status).toBe(400);
    expect(me.savePreferences).not.toHaveBeenCalled();
  });

  it("hides internal failures behind a 500 envelope", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    me.sessionUser.mockRejectedValue(new Error("connection refused at 10.0.0.5"));
    const response = await PUT(put(preferences));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "internal_error" });
  });
});
