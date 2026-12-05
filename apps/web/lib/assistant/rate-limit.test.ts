import { describe, expect, it } from "vitest";
import { limitRequest } from "./rate-limit";

const request = (ip: string, session?: string) =>
  new Request("http://localhost/api/assistant", {
    method: "POST",
    headers: { "x-forwarded-for": ip, ...(session ? { cookie: `better-auth.session_token=${session}` } : {}) },
  });

describe("limitRequest", () => {
  it("limits a guest per IP without affecting other visitors", () => {
    const now = 1_000_000;
    for (let i = 0; i < 20; i += 1) expect(limitRequest(request("10.1.0.1"), "test-ip", now)).toBeNull();
    expect(limitRequest(request("10.1.0.1"), "test-ip", now)).toBe(60);
    expect(limitRequest(request("10.1.0.2"), "test-ip", now)).toBeNull();
  });

  it("limits a signed-in session even when it changes network", () => {
    const now = 2_000_000;
    for (let i = 0; i < 20; i += 1) expect(limitRequest(request(`10.2.0.${i}`, "tok.sig"), "test-session", now)).toBeNull();
    expect(limitRequest(request("10.2.1.1", "tok.sig"), "test-session", now)).toBe(60);
    expect(limitRequest(request("10.2.1.1", "other.sig"), "test-session", now)).toBeNull();
  });

  it("keeps separate quotas per route", () => {
    const now = 3_000_000;
    for (let i = 0; i < 21; i += 1) limitRequest(request("10.3.0.1"), "test-a", now);
    expect(limitRequest(request("10.3.0.1"), "test-b", now)).toBeNull();
  });
});
