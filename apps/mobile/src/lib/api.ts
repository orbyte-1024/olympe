import { createApiClient } from '@olympe/contracts';
import Constants from 'expo-constants';

/**
 * EXPO_PUBLIC_API_URL is inlined in the bundle: it holds the public web URL, never a secret.
 * In development without it, the app talks to `next dev` on the computer running Metro.
 */
function apiBaseUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) return configured;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (__DEV__ && host) return `http://${host}:3000`;
  return '';
}

export const API_BASE_URL = apiBaseUrl();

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

const countingFetch: typeof fetch = async (input, init) => {
  const started = Date.now();
  stats = { ...stats, requests: stats.requests + 1 };
  listeners.forEach((listener) => listener());
  const response = await fetch(input, init);
  stats = { ...stats, lastLatencyMs: Date.now() - started };
  listeners.forEach((listener) => listener());
  return response;
};

export const api = createApiClient({ baseUrl: API_BASE_URL, fetch: countingFetch, timeoutMs: 12_000, retries: 2 });
