// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { createReader, readableBlocks } from "./reader";

function fakeSynth() {
  const spoken: SpeechSynthesisUtterance[] = [];
  return {
    spoken,
    speak: vi.fn((u: SpeechSynthesisUtterance) => spoken.push(u)),
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    finish: () => spoken.at(-1)?.onend?.(new Event("end") as SpeechSynthesisEvent),
  };
}
const makeUtterance = (text: string) => ({ text, lang: "" }) as SpeechSynthesisUtterance;

describe("read-aloud queue", () => {
  it("reads each block in order with the chosen language and highlights it", () => {
    document.body.innerHTML = "<nav><p>Menu</p></nav><main><h1>Title</h1><ul><li><p>Item</p></li></ul></main>";
    const synth = fakeSynth();
    const reader = createReader(synth, makeUtterance);
    const items = readableBlocks(document);
    expect(items.map((item) => item.text)).toEqual(["Title", "Item"]);

    reader.play(items, "mg");
    expect(synth.spoken[0]!).toMatchObject({ text: "Title", lang: "mg-MG" });
    expect(items[0]!.element?.style.outline).toContain("solid");

    synth.finish();
    expect(synth.spoken[1]!.text).toBe("Item");
    expect(items[0]!.element?.style.outline).toBe("");

    synth.finish();
    expect(reader.state).toBe("idle");
    expect(items[1]!.element?.style.outline).toBe("");
  });

  it("pauses, resumes and stops without reading the rest", () => {
    const synth = fakeSynth();
    const reader = createReader(synth, makeUtterance);
    reader.play([{ text: "One" }, { text: "Two" }], "fr");
    reader.pause();
    expect(reader.state).toBe("paused");
    reader.resume();
    expect(synth.resume).toHaveBeenCalled();

    reader.stop();
    expect(synth.cancel).toHaveBeenCalled();
    synth.finish(); // a cancelled utterance still fires onend in some browsers
    expect(synth.spoken).toHaveLength(1);
    expect(reader.state).toBe("idle");
  });
});
