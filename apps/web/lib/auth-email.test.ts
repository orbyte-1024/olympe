import { afterEach, describe, expect, it, vi } from "vitest";
import { sendOtpEmail } from "./auth-email";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sendOtpEmail", () => {
  it("logs the code only in development when Resend is not configured", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("RESEND_API_KEY", "");
    const info = vi.spyOn(console, "info").mockImplementation(() => {});

    await sendOtpEmail({ email: "learner@example.com", otp: "123456", type: "sign-in" });

    expect(info).toHaveBeenCalledWith("[auth:dev] sign-in code for learner@example.com: 123456");
  });

  it("refuses to drop an OTP in production without a Resend key", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RESEND_API_KEY", "");

    await expect(
      sendOtpEmail({ email: "learner@example.com", otp: "123456", type: "sign-in" }),
    ).rejects.toThrow("RESEND_API_KEY is not set");
  });

  it("sends the code through Resend without adding a provider dependency", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RESEND_API_KEY", "test-resend-key");
    vi.stubEnv("EMAIL_FROM", "Olympe <auth@example.com>");
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendOtpEmail({ email: "learner@example.com", otp: "123456", type: "sign-in" });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.resend.com/emails",
      expect.objectContaining({
        method: "POST",
        headers: {
          Authorization: "Bearer test-resend-key",
          "Content-Type": "application/json",
        },
        body: expect.stringContaining("123456"),
      }),
    );
  });

  it("surfaces Resend failures without including the OTP in the error", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RESEND_API_KEY", "test-resend-key");
    vi.stubEnv("EMAIL_FROM", "Olympe <auth@example.com>");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));

    await expect(
      sendOtpEmail({ email: "learner@example.com", otp: "123456", type: "sign-in" }),
    ).rejects.toThrow("Resend refused the login code (status 503).");
  });
});
