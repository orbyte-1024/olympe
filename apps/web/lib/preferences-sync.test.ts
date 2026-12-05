import { ApiError, type ReadingPreferences } from "@olympe/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { syncPreferences } from "./preferences-sync";

const local: ReadingPreferences = { textSize: "m", contrast: false, reduceMotion: false, dyslexiaFont: false, palette: "neutral" };
const saved: ReadingPreferences = { ...local, textSize: "l", dyslexiaFont: true };
const user = { id: "u1", name: "Lova", email: "lova@example.invalid", isAnonymous: false };

function fakeStore(initial: ReadingPreferences) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next: ReadingPreferences) => {
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("syncPreferences", () => {
  it("leaves guests' settings on the device", async () => {
    const api = { me: vi.fn().mockRejectedValue(new ApiError("unauthorized", 401)), savePreferences: vi.fn() };
    const store = fakeStore(local);
    syncPreferences(api, store);
    await vi.runAllTimersAsync();
    store.set(saved);
    await vi.runAllTimersAsync();
    expect(api.savePreferences).not.toHaveBeenCalled();
  });

  it("applies the account's settings without saving them back", async () => {
    const api = { me: vi.fn().mockResolvedValue({ user, preferences: saved }), savePreferences: vi.fn().mockResolvedValue(saved) };
    const store = fakeStore(local);
    syncPreferences(api, store);
    await vi.runAllTimersAsync();
    expect(store.get()).toEqual(saved);
    expect(api.savePreferences).not.toHaveBeenCalled();
  });

  it("uploads the device's settings when the account has none, then saves changes once", async () => {
    const api = { me: vi.fn().mockResolvedValue({ user, preferences: null }), savePreferences: vi.fn().mockResolvedValue(local) };
    const store = fakeStore(local);
    syncPreferences(api, store);
    await vi.runAllTimersAsync();
    expect(api.savePreferences).toHaveBeenCalledWith(local, expect.anything());

    store.set({ ...local, contrast: true });
    store.set({ ...local, contrast: true, textSize: "s" });
    await vi.runAllTimersAsync();
    expect(api.savePreferences).toHaveBeenCalledTimes(2);
    expect(api.savePreferences).toHaveBeenLastCalledWith({ ...local, contrast: true, textSize: "s" }, expect.anything());
  });
});
