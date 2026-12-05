import { describe, expect, it } from "vitest";
import { createCaptionTrack, MAX_CUE_CHARS, splitCaptions } from "./captions";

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
