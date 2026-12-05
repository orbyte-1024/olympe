import { describe, expect, it } from "vitest";
import { KeyPool, parseKeys } from "./key-pool";

describe("parseKeys", () => {
  it("splits, trims and deduplicates comma-separated keys", () => {
    expect(parseKeys(" a, b ,,a,c ")).toEqual(["a", "b", "c"]);
    expect(parseKeys(undefined)).toEqual([]);
  });
});

describe("KeyPool", () => {
  it("rotates round-robin", () => {
    const pool = new KeyPool(["a", "b", "c"]);
    expect([pool.next(), pool.next(), pool.next(), pool.next()]).toEqual(["a", "b", "c", "a"]);
  });

  it("does not reuse a failed key until the rest of the pool is exhausted", () => {
    let time = 0;
    const pool = new KeyPool(["a", "b"], () => time);
    expect(pool.next()).toBe("a");
    pool.fail("a", 1000);
    expect(pool.next()).toBe("b");
    expect(pool.next()).toBe("b");
    pool.fail("b", 1000);
    expect(pool.next()).toBeNull();
    time = 1000;
    expect(pool.next()).toBe("a");
  });

  it("makes a key usable again after success", () => {
    const pool = new KeyPool(["a"]);
    pool.fail("a", 60_000);
    expect(pool.next()).toBeNull();
    pool.succeed("a");
    expect(pool.next()).toBe("a");
  });
});
