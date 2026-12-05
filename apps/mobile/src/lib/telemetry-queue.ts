import type { TelemetryEvent } from '@olympe/contracts';

export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

const KEY = 'olympe:telemetry';
const BATCH = 50;

/**
 * Events wait in storage until they are sent, so nothing recorded offline is lost
 * when the app closes. Oldest events are dropped beyond `max`.
 */
export function createTelemetryQueue({
  storage,
  send,
  max = 200,
  now = Date.now,
}: {
  storage: KeyValueStorage;
  send: (events: TelemetryEvent[]) => Promise<unknown>;
  max?: number;
  now?: () => number;
}) {
  let flushing: Promise<number> | null = null;
  // Writes run one after another so a track() during a flush is never overwritten.
  let chain: Promise<unknown> = Promise.resolve();

  async function read(): Promise<TelemetryEvent[]> {
    try {
      const value = JSON.parse((await storage.getItem(KEY)) ?? '[]');
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function update(change: (events: TelemetryEvent[]) => TelemetryEvent[]) {
    const next = chain.then(async () => storage.setItem(KEY, JSON.stringify(change(await read()).slice(-max))));
    chain = next.catch(() => {});
    return next;
  }

  return {
    track(name: string, props?: TelemetryEvent['props']) {
      return update((events) => [...events, { name, at: now(), ...(props ? { props } : {}) }]);
    },
    pending: read,
    /** Sends every stored event; returns how many were sent. A failed batch stays queued. */
    flush() {
      flushing ??= (async () => {
        let sent = 0;
        try {
          for (;;) {
            await chain;
            const batch = (await read()).slice(0, BATCH);
            if (batch.length === 0) return sent;
            await send(batch);
            await update((events) => events.slice(batch.length));
            sent += batch.length;
          }
        } catch {
          return sent;
        } finally {
          flushing = null;
        }
      })();
      return flushing;
    },
  };
}
