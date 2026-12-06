import { expoClient } from '@better-auth/expo/client';
import { createApiClient } from '@olympe/contracts';
import { anonymousClient, emailOTPClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

/**
 * EXPO_PUBLIC_API_URL is inlined in the bundle: it holds the public web URL, never a secret.
 * In development without it, the app talks to `next dev` on the computer running Metro.
 */
function apiBaseUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) return configured;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (__DEV__ && host) return `http://${host}:3000`;
  return 'https://olympe-mg.vercel.app';
}

export const API_BASE_URL = apiBaseUrl();

/** Better Auth on the web server. The session cookie is kept in the device keychain (SecureStore). */
export const authClient = createAuthClient({
  baseURL: API_BASE_URL,
  plugins: [
    // Same scheme as app.json, which the server lists in its trusted origins.
    expoClient({ scheme: 'olympe', storagePrefix: 'olympe', storage: SecureStore }),
    emailOTPClient(),
    anonymousClient(),
  ],
});

type Listener = () => void;
const listeners = new Set<Listener>();
const INITIAL_STATS = { requests: 0, lastLatencyMs: null as number | null };
let stats = INITIAL_STATS;

/** Requests made in this session and the latency of the last answer, for lite mode and the home screen. */
export const networkStats = {
  get: () => stats,
  initial: () => INITIAL_STATS,
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export const countingFetch: typeof fetch = async (input, init) => {
  const started = Date.now();
  stats = { ...stats, requests: stats.requests + 1 };
  listeners.forEach((listener) => listener());
  // Signed in: send the session so /api/me and the per-session quotas know the account.
  const cookie = await authClient.getCookie();
  const headers = new Headers(init?.headers);
  if (cookie) headers.set('Cookie', cookie);
  const response = await fetch(input, { ...init, headers, credentials: 'omit' });
  stats = { ...stats, lastLatencyMs: Date.now() - started };
  listeners.forEach((listener) => listener());
  return response;
};

export const api = createApiClient({ baseUrl: API_BASE_URL, fetch: countingFetch, timeoutMs: 12_000, retries: 2 });
