import { NetworkStateType, useNetworkState } from 'expo-network';
import { useSyncExternalStore } from 'react';

import { networkStats } from './api';

export type Connection = { online: boolean; weak: boolean };

/** Above this, answers feel stuck: treat the connection as weak. */
export const WEAK_LATENCY_MS = 2_000;

export function isWeak(type: NetworkStateType | undefined, lastLatencyMs: number | null) {
  // Mobile data is often 2G/3G here; a slow last answer is weak whatever the network type.
  return type === NetworkStateType.CELLULAR || (lastLatencyMs !== null && lastLatencyMs > WEAK_LATENCY_MS);
}

export function useConnection(): Connection {
  const state = useNetworkState();
  const { lastLatencyMs } = useSyncExternalStore(networkStats.subscribe, networkStats.get, networkStats.initial);
  // Unknown until the first event: assume online rather than flashing an offline screen.
  const online = state.isInternetReachable ?? state.isConnected ?? true;
  return { online, weak: online && isWeak(state.type, lastLatencyMs) };
}
