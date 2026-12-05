import { describe, expect, it, vi } from "vitest";

// Storage has its own database test (lib/telemetry.test.ts); routes are checked in isolation.
vi.mock("../../lib/telemetry", () => ({ storeTelemetry: vi.fn(async () => {}) }));
import { GET as faq } from "./faq/route";
import { POST as telemetry } from "./telemetry/route";

const post = (body: unknown, ip = "10.0.0.1") =>
  new Request("http://localhost/api/telemetry", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });

describe("GET /api/faq", () => {
  it.each(["fr", "mg", "en"])("lists the FAQ in %s", async (locale) => {
    const response = await faq(new Request(`http://localhost/api/faq?locale=${locale}`));
    const body = await response.json();
    expect(body.locale).toBe(locale);
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.items[0]).toEqual({ key: expect.any(String), question: expect.any(String), answer: expect.any(String) });
  });

  it("refuses an unknown locale", async () => {
    expect((await faq(new Request("http://localhost/api/faq?locale=de"))).status).toBe(400);
  });
});

describe("POST /api/telemetry", () => {
  it("accepts a batch of product events", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const response = await telemetry(post({ events: [{ name: "app.open", at: 1 }, { name: "lite_mode.on", at: 2, props: { auto: true } }] }));
    expect(await response.json()).toEqual({ accepted: 2 });
  });

  it.each([
    { events: [] },
    { events: [{ name: "Has Spaces", at: 1 }] },
    { events: [{ name: "app.open", at: 1, email: "a@b.c" }] },
    { events: [{ name: "app.open", at: 1, props: { text: "x".repeat(200) } }] },
  ])("refuses free text and unknown fields %#", async (body) => {
    expect((await telemetry(post(body, "10.0.0.2"))).status).toBe(400);
  });
});
