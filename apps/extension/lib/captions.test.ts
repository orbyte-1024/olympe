import { describe, expect, it } from "vitest";
import { createCaptionTrack, cuesFromSegments, MAX_CUE_CHARS, splitCaptions } from "./captions";

describe("caption segmentation", () => {
  it("cuts at sentence ends and spreads the chunk's time by length, without gaps", () => {
    const cues = splitCaptions("Hello there.  How are you today?", 10, 20);
    expect(cues.map((cue) => cue.text)).toEqual(["Hello there.", "How are you today?"]);
    expect(cues[0]!.start).toBe(10);
    expect(cues[0]!.end).toBeCloseTo(10 + (10 * 12) / 30);
    expect(cues[1]!.start).toBe(cues[0]!.end);
    expect(cues[1]!.end).toBe(20);
  });

  it("wraps a long sentence, preferring a comma past the middle", () => {
    const long = `${"word ".repeat(12)}and then, ${"more words ".repeat(10)}end.`;
    const cues = splitCaptions(long, 0, 10);
    expect(cues.length).toBeGreaterThan(1);
    expect(cues.every((cue) => cue.text.length <= MAX_CUE_CHARS)).toBe(true);
    expect(cues[0]!.text.endsWith("then,")).toBe(true);
    expect(cues.map((cue) => cue.text).join(" ")).toBe(long.replace(/\s+/g, " ").trim());
  });

  it("gives nothing for silence or an empty range", () => {
    expect(splitCaptions("   ", 0, 5)).toEqual([]);
    expect(splitCaptions("Hi.", 5, 5)).toEqual([]);
  });
});

describe("caption track", () => {
  it("replaces cues when a newer chunk covers the full old range", () => {
    const track = createCaptionTrack();
    track.add("Old.", 0, 8, null);
    track.add("New.", 0, 8, null);

    expect(track.textAt(4)).toBe("New.");
  });

  it("retains old cues fully outside a partial replacement", () => {
    const track = createCaptionTrack();
    track.add("Unused.", 0, 12, null, [
      { start: 0, end: 2, text: "Left." },
      { start: 4, end: 6, text: "Old middle." },
      { start: 10, end: 12, text: "Right." },
    ]);
    track.add("Unused.", 4, 8, null, [{ start: 0, end: 4, text: "New middle." }]);

    expect(track.textAt(1)).toBe("Left.");
    expect(track.textAt(5)).toBe("New middle.");
    expect(track.textAt(11)).toBe("Right.");
  });

  it("drops cues crossing either replacement boundary without truncating them", () => {
    const track = createCaptionTrack();
    track.add("Unused.", 0, 12, null, [
      { start: 1, end: 3, text: "Left." },
      { start: 3, end: 5, text: "Crosses start." },
      { start: 7, end: 9, text: "Crosses end." },
      { start: 9, end: 11, text: "Right." },
    ]);
    track.add("Unused.", 4, 8, null, [{ start: 0, end: 4, text: "Replacement." }]);

    expect(track.textAt(2)).toBe("Left.");
    expect(track.textAt(3.5)).toBe("");
    expect(track.textAt(5)).toBe("Replacement.");
    expect(track.textAt(8.5)).toBe("");
    expect(track.textAt(10)).toBe("Right.");
  });

  it("falls back to proportional cues when segments are empty", () => {
    const track = createCaptionTrack();
    track.add("First. Second.", 0, 8, null, []);

    expect(track.textAt(1)).toBe("First.");
    expect(track.textAt(4)).toBe("Second.");
  });

  it("falls back to proportional cues when all segments are invalid", () => {
    const track = createCaptionTrack();
    track.add("First. Second.", 0, 8, null, [
      { start: Number.NaN, end: 2, text: "Invalid." },
      { start: 4, end: 4, text: "Zero duration." },
    ]);

    expect(track.textAt(1)).toBe("First.");
    expect(track.textAt(4)).toBe("Second.");
  });

  it("uses partially valid segments without adding proportional duplicates", () => {
    const track = createCaptionTrack();
    track.add("Fallback.", 0, 8, null, [
      { start: 2, end: 4, text: "Segment." },
      { start: Number.NaN, end: 5, text: "Invalid." },
    ]);

    expect(track.textAt(1)).toBe("");
    expect(track.textAt(3)).toBe("Segment.");
    expect(track.textAt(6)).toBe("");
  });

  it("converts valid chunk-relative segments to sorted absolute cues and rejects invalid timing", () => {
    expect(cuesFromSegments([
      { start: 1.5, end: 4, text: "Second." },
      { start: 0.2, end: 2, text: "First." },
      { start: 6, end: 9, text: "Clipped." },
      { start: 3, end: 3, text: "Zero." },
      { start: Number.NaN, end: 2, text: "Bad." },
      { start: 4, end: 5, text: "   " },
    ], 16, 24)).toEqual([
      { start: 16.2, end: 18, text: "First." },
      { start: 18, end: 20, text: "Second." },
      { start: 22, end: 24, text: "Clipped." },
    ]);
  });

  it("shows a live chunk once, delayed by the time its transcription took", () => {
    const track = createCaptionTrack();
    // Speech from 0 to 8 s arrived when the video was at 10 s.
    track.add("First. Second.", 0, 8, 10);
    expect(track.textAt(10.5)).toBe("First.");
    expect(track.textAt(16)).toBe("Second.");
    expect(track.textAt(18.5)).toBe("");
  });

  it("shows cues in sync when the video plays their time again, at any speed", () => {
    const track = createCaptionTrack();
    track.add("First. Second.", 0, 8, 10);
    track.unsync(); // the user sought back
    expect(track.textAt(1)).toBe("First.");
    expect(track.textAt(7)).toBe("Second.");
    expect(track.textAt(12)).toBe("");
  });

  it("replaces an older transcription of the same moment and knows what is covered", () => {
    const track = createCaptionTrack();
    track.add("Old.", 0, 8, null);
    track.add("Next.", 8, 16, null);
    expect(track.covered(1, 15)).toBe(true);
    expect(track.covered(12, 30)).toBe(false);
    track.add("New.", 4, 12, null);
    expect(track.textAt(1)).toBe("");
    expect(track.textAt(5)).toBe("New.");
    track.clear();
    expect(track.textAt(5)).toBe("");
  });
});
