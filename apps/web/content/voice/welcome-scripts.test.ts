import { describe, expect, it } from "vitest";
import {
  APP_NAME_PLACEHOLDER,
  resolveWelcomeCues,
  resolveWelcomeTranscript,
  welcomeScripts,
} from "./welcome-scripts";
import { VOICE_LOCALES } from "../../lib/voice/types";

describe("welcome scripts", () => {
  it("keeps every language within a short 15 to 20 second range", () => {
    for (const locale of VOICE_LOCALES) {
      const cues = welcomeScripts[locale].cues;
      expect(cues.length).toBeGreaterThan(0);
      expect(cues[0]?.startMs).toBe(0);

      const duration = cues.at(-1)?.endMs ?? 0;
      expect(duration).toBeGreaterThanOrEqual(15_000);
      expect(duration).toBeLessThanOrEqual(20_000);

      cues.forEach((cue, index) => {
        expect(cue.startMs).toBeLessThan(cue.endMs);
        const previous = cues[index - 1];
        if (previous) expect(cue.startMs).toBe(previous.endMs);
      });
    }
  });

  it("replaces the app name placeholder in every cue", () => {
    for (const locale of VOICE_LOCALES) {
      const cues = resolveWelcomeCues(locale, "Demo App");
      expect(cues.some((cue) => cue.text.includes("Demo App"))).toBe(true);
      expect(cues.every((cue) => !cue.text.includes(APP_NAME_PLACEHOLDER))).toBe(true);
      expect(resolveWelcomeTranscript(locale, "Demo App")).toBe(cues.map((cue) => cue.text).join(" "));
    }
  });
});
