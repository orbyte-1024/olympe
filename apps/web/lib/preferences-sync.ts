import type { ApiClient, ReadingPreferences } from "@olympe/contracts";
import { getPreferences, setPreferences, subscribePreferences } from "./preferences";

const SAVE_DELAY_MS = 800;

type Store = {
  get: () => ReadingPreferences;
  set: (preferences: ReadingPreferences) => void;
  subscribe: (listener: () => void) => () => void;
};

const browserStore: Store = { get: getPreferences, set: setPreferences, subscribe: subscribePreferences };

/**
 * Keeps the reading settings of a signed-in person in their account. Guests and offline
 * visitors are untouched: settings stay on the device. On load the account wins, unless it
 * has nothing saved yet, in which case the device's settings become the account's.
 * Returns a cleanup function.
 */
export function syncPreferences(api: Pick<ApiClient, "me" | "savePreferences">, store: Store = browserStore) {
  const controller = new AbortController();
  let signedIn = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const save = () => void api.savePreferences(store.get(), { signal: controller.signal }).catch(() => {});

  api
    .me({ signal: controller.signal })
    .then(({ preferences }) => {
      if (preferences) store.set(preferences);
      else save();
      // Set after applying the account's settings, so applying them does not save them back.
      signedIn = true;
    })
    .catch(() => {
      // Not signed in, offline or rate limited: keep the device settings.
    });

  const unsubscribe = store.subscribe(() => {
    if (!signedIn) return;
    clearTimeout(timer);
    timer = setTimeout(save, SAVE_DELAY_MS);
  });

  return () => {
    controller.abort();
    clearTimeout(timer);
    unsubscribe();
  };
}
