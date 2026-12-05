import { describe, expect, it } from "vitest";
import { EVENT_FAQ, formatEventFaq } from "./event-faq";

describe("EVENT_FAQ", () => {
  it("uses unique kebab-case ids", () => {
    const ids = EVENT_FAQ.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("names the event and its organizers", () => {
    const text = formatEventFaq();
    expect(text).toContain("Inclusion Through Digital");
    for (const organizer of ["Red Shalk Inclusion", "JCI Antananarivo", "In Charge Madagascar"]) {
      expect(text).toContain(organizer);
    }
  });

  it("contains no contact details", () => {
    const text = formatEventFaq();
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.\w+/);
    expect(text).not.toMatch(/\+?\d[\d\s-]{7,}\d/);
    expect(text).not.toMatch(/https?:\/\//);
  });

  it("formats one bullet per entry", () => {
    expect(formatEventFaq().split("\n")).toHaveLength(EVENT_FAQ.length);
    expect(formatEventFaq([])).toBe("");
  });
});
