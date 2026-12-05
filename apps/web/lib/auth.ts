import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { anonymous, emailOTP } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { accessibilityProfiles, atlasProgress } from "../db/schema";
import { sendOtpEmail } from "./auth-email";

const webUrl = process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_WEBAPP_URL ?? "http://localhost:3000";
const webOrigin = new URL(webUrl).origin;
const webRpId = new URL(webUrl).hostname;

/**
 * Moves the rows an anonymous learner created onto the account they just signed into.
 * A guest who already has data on the target account keeps it; the guest copy is dropped.
 */
async function transferLearnerData(anonymousId: string, userId: string) {
  await db().transaction(async (tx) => {
    const [guestProfile] = await tx
      .select({ userId: accessibilityProfiles.userId })
      .from(accessibilityProfiles)
      .where(eq(accessibilityProfiles.userId, anonymousId))
      .limit(1);
    if (guestProfile) {
      const [existingProfile] = await tx
        .select({ userId: accessibilityProfiles.userId })
        .from(accessibilityProfiles)
        .where(eq(accessibilityProfiles.userId, userId))
        .limit(1);
      if (existingProfile) {
        await tx.delete(accessibilityProfiles).where(eq(accessibilityProfiles.userId, anonymousId));
      } else {
        await tx
          .update(accessibilityProfiles)
          .set({ userId })
          .where(eq(accessibilityProfiles.userId, anonymousId));
      }
    }

    const [guestProgress] = await tx
      .select({ userId: atlasProgress.userId })
      .from(atlasProgress)
      .where(eq(atlasProgress.userId, anonymousId))
      .limit(1);
    if (guestProgress) {
      const [existingProgress] = await tx
        .select({ userId: atlasProgress.userId })
        .from(atlasProgress)
        .where(eq(atlasProgress.userId, userId))
        .limit(1);
      if (existingProgress) {
        await tx.delete(atlasProgress).where(eq(atlasProgress.userId, anonymousId));
      } else {
        await tx.update(atlasProgress).set({ userId }).where(eq(atlasProgress.userId, anonymousId));
      }
    }
  });
}

function createAuth() {
  return betterAuth({
    baseURL: webUrl,
    database: drizzleAdapter(db(), { provider: "pg", usePlural: true }),
    emailAndPassword: { enabled: true },
    socialProviders:
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            },
          }
        : {},
    // The Expo app opens OAuth in a browser, so its scheme must be trusted too.
    trustedOrigins: [...new Set([webOrigin, "http://localhost:3000", "mobile://"])],
    plugins: [
      emailOTP({
        expiresIn: 300,
        otpLength: 6,
        storeOTP: "hashed",
        async sendVerificationOTP({ email, otp, type }) {
          await sendOtpEmail({ email, otp, type });
        },
      }),
      passkey({ rpID: webRpId, origin: webOrigin }),
      anonymous({
        async onLinkAccount({ anonymousUser, newUser }) {
          await transferLearnerData(anonymousUser.user.id, newUser.user.id);
        },
      }),
      nextCookies(),
    ],
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

let authInstance: AuthInstance | undefined;

/** Initialize Better Auth only when a request needs it, not while Next.js builds routes. */
export function getAuth(): AuthInstance {
  authInstance ??= createAuth();
  return authInstance;
}

export type AuthSession = Awaited<ReturnType<AuthInstance["api"]["getSession"]>>;
