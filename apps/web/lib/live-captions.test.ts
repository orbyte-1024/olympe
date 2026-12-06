import { describe, expect, it } from "vitest";
import { appendCaption, cleanCaption } from "./live-captions";

describe("cleanCaption", () => {
  it("keeps real speech and trims it", () => {
    expect(cleanCaption("  Bonjour, vous allez bien ?  ")).toBe("Bonjour, vous allez bien ?");
  });

  it("drops silence and the credits models invent over it", () => {
    expect(cleanCaption("")).toBeNull();
    expect(cleanCaption(" ... ")).toBeNull();
    expect(cleanCaption("Sous-titres réalisés par la communauté d'Amara.org")).toBeNull();
    expect(cleanCaption("Thanks for watching!")).toBeNull();
  });
});

describe("appendCaption", () => {
  it("adds kept slices and caps the history", () => {
    expect(appendCaption(["a"], "b")).toEqual(["a", "b"]);
    expect(appendCaption(["a"], "Merci d’avoir regardé")).toEqual(["a"]);
    expect(appendCaption(["a", "b", "c"], "d", 2)).toEqual(["c", "d"]);
  });
});
