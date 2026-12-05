import { describe, expect, it } from "vitest";
import { activeCueIndex, parseVoiceManifest, probeAudioSource } from "./player";
import type { VoiceCue } from "./types";

const cues: VoiceCue[] = [
  { startMs: 0, endMs: 1_000, text: "One" },
  { startMs: 1_000, endMs: 2_500, text: "Two" },
  { startMs: 2_500, endMs: 4_000, text: "Three" },
];

function response(body: BodyInit | null, status = 200, contentType = "audio/mpeg") {
  return new Response(body, { status, headers: { "Content-Type": contentType } });
}

describe("activeCueIndex", () => {
  it("follows the cue boundaries while audio plays", () => {
    expect(activeCueIndex(cues, -1)).toBe(-1);
    expect(activeCueIndex(cues, 0)).toBe(0);
    expect(activeCueIndex(cues, 999)).toBe(0);
    expect(activeCueIndex(cues, 1_000)).toBe(1);
    expect(activeCueIndex(cues, 2_500)).toBe(2);
    expect(activeCueIndex(cues, 9_000)).toBe(2);
  });

  it("returns -1 when there is nothing to show", () => {
    expect(activeCueIndex([], 500)).toBe(-1);
  });
});

describe("probeAudioSource", () => {
  it("uses the mp3 when the file is available", async () => {
    const probe = await probeAudioSource("/audio/welcome-fr.mp3", async () =>
      response(new Uint8Array([1, 2, 3])),
    );

    expect(probe.kind).toBe("audio");
    if (probe.kind === "audio") expect(probe.blob.size).toBe(3);
  });

  it("falls back to speech on a 404", async () => {
    const probe = await probeAudioSource("/audio/welcome-fr.mp3", async () =>
      response(null, 404),
    );

    expect(probe).toEqual({ kind: "speech", reason: "missing" });
  });

  it("falls back to speech when the network is offline", async () => {
    const probe = await probeAudioSource("/audio/welcome-fr.mp3", async () => {
      throw new TypeError("offline");
    });

    expect(probe).toEqual({ kind: "speech", reason: "offline" });
  });

  it("rejects an empty body or an HTML error page", async () => {
    const empty = await probeAudioSource("/audio/welcome-fr.mp3", async () => response(null, 200));
    const html = await probeAudioSource("/audio/welcome-fr.mp3", async () =>
      response("<html>Not found</html>", 200, "text/html"),
    );

    expect(empty).toEqual({ kind: "speech", reason: "empty" });
    expect(html).toEqual({ kind: "speech", reason: "invalid" });
  });
});

describe("parseVoiceManifest", () => {
  const track = {
    locale: "fr",
    audioPath: "/audio/welcome-fr.mp3",
    durationMs: 1_000,
    sizeBytes: 12,
    sha256: "abc",
    cues: [{ startMs: 0, endMs: 1_000, text: "Bonjour" }],
    transcript: "Bonjour",
  };

  it("accepts a complete manifest", () => {
    const manifest = {
      version: 1,
      tracks: {
        fr: track,
        mg: { ...track, locale: "mg" },
        en: { ...track, locale: "en" },
      },
    };
    expect(parseVoiceManifest(manifest)).not.toBeNull();
  });

  it("rejects a malformed manifest", () => {
    expect(parseVoiceManifest(null)).toBeNull();
    expect(parseVoiceManifest({ version: 1, tracks: { fr: track } })).toBeNull();
    expect(parseVoiceManifest({ version: 1, tracks: { fr: { ...track, cues: [{}] }, mg: track, en: track } })).toBeNull();
  });
});
