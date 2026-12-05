import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import type { Connection } from './network';

/** auto: lite on weak connections only. */
export type LiteSetting = 'auto' | 'on' | 'off';

const KEY = 'olympe:lite-mode';
const listeners = new Set<() => void>();
type Snapshot = { setting: LiteSetting; ready: boolean };
const INITIAL: Snapshot = { setting: 'auto', ready: false };
let snapshot = INITIAL;
let loaded = false;

// Read on first use, not at import: server rendering (Expo web) has no storage.
function load() {
  if (loaded) return;
  loaded = true;
  void AsyncStorage.getItem(KEY)
    .catch(() => null)
    .then((stored) => {
      const setting = stored === 'on' || stored === 'off' ? stored : snapshot.setting;
      snapshot = { setting, ready: true };
      listeners.forEach((listener) => listener());
    });
}

export function setLiteSetting(next: LiteSetting) {
  snapshot = { setting: next, ready: true };
  listeners.forEach((listener) => listener());
  void AsyncStorage.setItem(KEY, next);
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Lite mode hides heavy media and skips background requests. */
export function useLiteMode({ weak }: Connection) {
  const { setting, ready } = useSyncExternalStore(subscribe, () => snapshot, () => INITIAL);
  return { setting, ready, lite: setting === 'on' || (setting === 'auto' && weak) };
}
