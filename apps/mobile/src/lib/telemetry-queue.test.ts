import { describe, expect, it, vi } from 'vitest';

import { createTelemetryQueue } from './telemetry-queue';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: async (key: string) => data.get(key) ?? null,
    setItem: async (key: string, value: string) => void data.set(key, value),
  };
}

describe('createTelemetryQueue', () => {
  it('keeps events recorded offline and sends them once when the connection returns', async () => {
    const storage = memoryStorage();
    const send = vi.fn().mockRejectedValueOnce(new TypeError('offline')).mockResolvedValue({ accepted: 2 });
    const queue = createTelemetryQueue({ storage, send, now: () => 1 });

    await queue.track('app.open');
    await queue.track('faq.open', { key: 'offline' });
    await expect(queue.flush()).resolves.toBe(0); // offline: nothing lost
    expect(await queue.pending()).toHaveLength(2);

    await expect(queue.flush()).resolves.toBe(2);
    await expect(queue.flush()).resolves.toBe(0); // already sent: not sent twice
    expect(send).toHaveBeenCalledTimes(2);
    expect(send).toHaveBeenLastCalledWith([
      { name: 'app.open', at: 1 },
      { name: 'faq.open', at: 1, props: { key: 'offline' } },
    ]);
  });

  it('survives an app restart', async () => {
    const storage = memoryStorage();
    await createTelemetryQueue({ storage, send: vi.fn() }).track('app.open');
    const send = vi.fn().mockResolvedValue({});
    await createTelemetryQueue({ storage, send }).flush();
    expect(send).toHaveBeenCalledWith([expect.objectContaining({ name: 'app.open' })]);
  });

  it('sends in batches of 50 and caps the queue', async () => {
    const send = vi.fn().mockResolvedValue({});
    const queue = createTelemetryQueue({ storage: memoryStorage(), send, max: 120 });
    for (let i = 0; i < 130; i += 1) await queue.track('tap');
    expect(await queue.pending()).toHaveLength(120);
    await expect(queue.flush()).resolves.toBe(120);
    expect(send.mock.calls.map(([events]) => events.length)).toEqual([50, 50, 20]);
  });

  it('runs one flush at a time and keeps events tracked meanwhile', async () => {
    let release!: () => void;
    const send = vi.fn(() => new Promise<void>((resolve) => (release = resolve)));
    const queue = createTelemetryQueue({ storage: memoryStorage(), send });
    await queue.track('first');
    const first = queue.flush();
    const second = queue.flush();
    expect(second).toBe(first);
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    await queue.track('during');
    release();
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    release();
    await expect(first).resolves.toBe(2);
    expect(await queue.pending()).toEqual([]);
  });

  it('starts over when storage holds garbage', async () => {
    const storage = memoryStorage();
    await storage.setItem('olympe:telemetry', '{not json');
    const queue = createTelemetryQueue({ storage, send: vi.fn() });
    await queue.track('app.open');
    expect(await queue.pending()).toHaveLength(1);
  });
});
