import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ sessionUser: vi.fn(), readAtlasProgress: vi.fn(), syncAtlasProgress: vi.fn() }));
vi.mock("../../../../lib/me", () => ({ sessionUser: mocks.sessionUser }));
vi.mock("../../../../lib/atlas-sync", () => ({ readAtlasProgress: mocks.readAtlasProgress, syncAtlasProgress: mocks.syncAtlasProgress }));

const { GET } = await import("./route");
const { POST } = await import("./sync/route");

const user = { id: "u1" };
const event = { eventId: "c902ce6e-a02c-44da-a74a-35d610625e80", occurredAt: "2026-12-06T10:00:00.000Z", type: "xp_earned", lessonId: "l1", amount: 10 };
const post = (body: unknown) =>
  new Request("http://localhost/api/atlas/progress/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 250)}` },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "info").mockImplementation(() => {});
});

describe("GET /api/atlas/progress", () => {
  it("answers 401 without a session and reads nothing", async () => {
    mocks.sessionUser.mockResolvedValue(null);
    expect((await GET(new Request("http://localhost/api/atlas/progress"))).status).toBe(401);
    expect(mocks.readAtlasProgress).not.toHaveBeenCalled();
  });

  it("returns the learner's snapshot", async () => {
    mocks.sessionUser.mockResolvedValue(user);
    mocks.readAtlasProgress.mockResolvedValue({ serverVersion: 3 });
    const response = await GET(new Request("http://localhost/api/atlas/progress"));
    expect(await response.json()).toEqual({ serverVersion: 3 });
    expect(mocks.readAtlasProgress).toHaveBeenCalledWith("u1");
  });
});

describe("POST /api/atlas/progress/sync", () => {
  it("answers 401 without a session and writes nothing", async () => {
    mocks.sessionUser.mockResolvedValue(null);
    expect((await POST(post({ baseVersion: 0, events: [event] }))).status).toBe(401);
    expect(mocks.syncAtlasProgress).not.toHaveBeenCalled();
  });

  it("refuses an invalid batch with field paths only", async () => {
    mocks.sessionUser.mockResolvedValue(user);
    const response = await POST(post({ baseVersion: 0, events: [{ ...event, amount: -1 }] }));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "invalid_request" });
    expect(mocks.syncAtlasProgress).not.toHaveBeenCalled();
  });

  it("syncs a valid batch for the signed-in learner", async () => {
    mocks.sessionUser.mockResolvedValue(user);
    mocks.syncAtlasProgress.mockResolvedValue({ serverVersion: 1 });
    const response = await POST(post({ baseVersion: 0, events: [event] }));
    expect(response.status).toBe(200);
    expect(mocks.syncAtlasProgress).toHaveBeenCalledWith("u1", { baseVersion: 0, events: [event] });
  });
});
