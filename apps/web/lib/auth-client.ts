"use client";

import { passkeyClient } from "@better-auth/passkey/client";
import { createAuthClient } from "better-auth/react";
import { anonymousClient, emailOTPClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_WEBAPP_URL ?? (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"),
  plugins: [anonymousClient(), emailOTPClient(), passkeyClient()],
});
