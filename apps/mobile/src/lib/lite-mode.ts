import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import type { Connection } from './network';

/** auto: lite on weak connections only. */
export type LiteSetting = 'auto' | 'on' | 'off';

const KEY = 'olympe:lite-mode';
const listeners = new Set<() => void>();
let setting: LiteSetting = 'auto';

void AsyncStorage.getItem(KEY).then((stored) => {
  if (stored === 'on' || stored === 'off' || stored === 'auto') {
    setting = stored;
    listeners.forEach((listener) => listener());
  }
});

export function setLiteSetting(next: LiteSetting) {
  setting = next;
  listeners.forEach((listener) => listener());
  void AsyncStorage.setItem(KEY, next);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Lite mode hides heavy media and skips background requests. */
export function useLiteMode({ weak }: Connection) {
  const current = useSyncExternalStore(subscribe, () => setting);
  return { setting: current, lite: current === 'on' || (current === 'auto' && weak) };
}
