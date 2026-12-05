type OtpType = "sign-in" | "email-verification" | "forget-password" | "change-email";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

const SUBJECTS: Record<OtpType, string> = {
  "sign-in": "Votre code de connexion Olympe",
  "email-verification": "Confirmez votre adresse e-mail Olympe",
  "forget-password": "Réinitialisez votre mot de passe Olympe",
  "change-email": "Votre code de changement d'adresse e-mail Olympe",
};

/**
 * Sends the OTP with Resend's REST API, so the app does not pull an SDK for one request.
 * Without a key, development prints the code to the server console and production refuses:
 * a login code must never be silently dropped.
 */
export async function sendOtpEmail({ email, otp, type }: { email: string; otp: string; type: OtpType }) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY is not set: the login code cannot be sent.");
    }
    console.info(`[auth:dev] ${type} code for ${email}: ${otp}`);
    return;
  }

  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("EMAIL_FROM is not set: Resend needs a verified sender address.");

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: email,
      subject: SUBJECTS[type],
      text: `Votre code Olympe : ${otp}\n\nIl expire dans quelques minutes. Si vous n'avez rien demandé, ignorez cet e-mail.`,
    }),
  });

  if (!response.ok) {
    // The OTP itself stays out of logs; only the provider status is useful for debugging.
    throw new Error(`Resend refused the login code (status ${response.status}).`);
  }
}
