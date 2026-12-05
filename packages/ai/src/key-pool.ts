/** Parses a comma-separated env value into a list of distinct, non-empty keys. */
export function parseKeys(value: string | undefined): string[] {
  return [...new Set((value ?? "").split(",").map((key) => key.trim()).filter(Boolean))];
}

/**
 * Round-robin over a provider's keys. A key that just failed sits out for a cooldown, so it is
 * not reused while another key of the pool is still available.
 */
export class KeyPool {
  private cursor = 0;
  private readonly coolingUntil = new Map<string, number>();

  constructor(
    private readonly keys: readonly string[],
    private readonly now: () => number = Date.now,
  ) {}

  get size() {
    return this.keys.length;
  }

  /** Next usable key, or null when every key is cooling down. */
  next(): string | null {
    const time = this.now();
    for (let offset = 0; offset < this.keys.length; offset += 1) {
      const index = (this.cursor + offset) % this.keys.length;
      const key = this.keys[index]!;
      if ((this.coolingUntil.get(key) ?? 0) <= time) {
        this.cursor = (index + 1) % this.keys.length;
        return key;
      }
    }
    return null;
  }

  fail(key: string, cooldownMs: number) {
    this.coolingUntil.set(key, this.now() + cooldownMs);
  }

  succeed(key: string) {
    this.coolingUntil.delete(key);
  }
}
