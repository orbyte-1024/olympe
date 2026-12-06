import { describe, expect, it } from "vitest";
import { malagasyWikisigns } from "./malagasy-wikisigns";

describe("Wikisigns Malagasy dictionary", () => {
  it("has unique, credited entries with a well-formed video id", () => {
    expect(malagasyWikisigns.length).toBeGreaterThan(0);
    expect(new Set(malagasyWikisigns.map((entry) => entry.id)).size).toBe(malagasyWikisigns.length);
    for (const entry of malagasyWikisigns) {
      expect(entry).toMatchObject({ locale: "mg", source: "wikisigns", license: "CC BY-SA 4.0" });
      expect(entry.glose.trim()).not.toBe("");
      expect(entry.url).toMatch(/^https:\/\/www\.wikisigns\.org\/madagascar\/malagasy\//);
      if (entry.youtubeId !== null) expect(entry.youtubeId).toMatch(/^[A-Za-z0-9_-]{11}$/);
    }
  });
});
