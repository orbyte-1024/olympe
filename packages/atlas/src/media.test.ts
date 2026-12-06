import { describe, expect, it } from "vitest";
import { atlasCurriculumSchema, type MediaSource } from "@olympe/contracts";
import { isMediaKind, resolveMediaPresentation } from "@olympe/contracts";
import { atlasCurriculum, DEMO_SIGN_LANGUAGE } from "./curriculum";

function media(overrides: Partial<MediaSource> = {}): MediaSource {
  const sample = atlasCurriculum.signs[0]!.media;
  return {
    kind: "image",
    src: "/media/default.png",
    alt: sample.alt,
    captions: sample.captions,
    placeholder: true,
    loop: false,
    slowMotionAvailable: false,
    ...overrides,
  };
}

describe("resolveMediaPresentation", () => {
  it("renders an image as a still frame", () => {
    const presentation = resolveMediaPresentation(
      media({ kind: "image", src: "/media/a.png", loop: false, slowMotionAvailable: false }),
    );
    expect(presentation).toMatchObject({
      kind: "image",
      src: "/media/a.png",
      loop: false,
      playbackRate: 1,
      canReplay: false,
      canSlowDown: false,
      activeAngle: "primary",
    });
  });

  it("loops a gif without offering replay or slow motion", () => {
    const presentation = resolveMediaPresentation(
      media({ kind: "gif", src: "/media/a.gif", loop: true, slowMotionAvailable: true }),
    );
    expect(presentation).toMatchObject({
      kind: "gif",
      loop: true,
      playbackRate: 1,
      canReplay: false,
      canSlowDown: false,
    });
  });

  it("loops a video and offers replay and slow motion", () => {
    const presentation = resolveMediaPresentation(
      media({ kind: "video", src: "/media/a.mp4", loop: true, slowMotionAvailable: true }),
    );
    expect(presentation).toMatchObject({
      kind: "video",
      loop: true,
      playbackRate: 1,
      canReplay: true,
      canSlowDown: true,
      hasSecondAngle: false,
    });
  });

  it("halves the playback rate in slow motion", () => {
    const presentation = resolveMediaPresentation(
      media({ kind: "video", src: "/media/a.mp4", slowMotionAvailable: true }),
      { slowMotion: true },
    );
    expect(presentation.playbackRate).toBe(0.5);
    expect(presentation.canSlowDown).toBe(true);
  });

  it("ignores slow motion when the asset does not allow it", () => {
    const presentation = resolveMediaPresentation(
      media({ kind: "video", src: "/media/a.mp4", slowMotionAvailable: false }),
      { slowMotion: true },
    );
    expect(presentation.playbackRate).toBe(1);
    expect(presentation.canSlowDown).toBe(false);
  });

  it("switches to the second angle when asked", () => {
    const withAngle = media({
      kind: "video",
      src: "/media/a.mp4",
      slowMotionAvailable: true,
      secondAngle: { kind: "video", src: "/media/b.mp4" },
    });
    const presentation = resolveMediaPresentation(withAngle, { preferSecondAngle: true });
    expect(presentation).toMatchObject({
      src: "/media/b.mp4",
      activeAngle: "second",
      hasSecondAngle: true,
      canReplay: true,
    });
    // Slow motion is only offered on the primary angle.
    expect(presentation.canSlowDown).toBe(false);
    expect(presentation.playbackRate).toBe(1);
  });

  it("falls back to the primary angle when no second angle exists", () => {
    const presentation = resolveMediaPresentation(
      media({ kind: "image", src: "/media/a.png" }),
      { preferSecondAngle: true },
    );
    expect(presentation.src).toBe("/media/a.png");
    expect(presentation.activeAngle).toBe("primary");
    expect(presentation.hasSecondAngle).toBe(false);
  });

  it("reports whether a second angle exists even when unused", () => {
    const withAngle = media({
      secondAngle: { kind: "image", src: "/media/b.png" },
    });
    expect(resolveMediaPresentation(withAngle).hasSecondAngle).toBe(true);
  });

  it("derives capabilities from the resolved angle kind", () => {
    const mixed = media({
      kind: "video",
      src: "/media/a.mp4",
      loop: true,
      slowMotionAvailable: true,
      secondAngle: { kind: "image", src: "/media/b.png" },
    });
    const presentation = resolveMediaPresentation(mixed, { preferSecondAngle: true });
    expect(presentation.kind).toBe("image");
    expect(presentation.loop).toBe(false);
    expect(presentation.canReplay).toBe(false);
  });
});

describe("isMediaKind", () => {
  it("accepts the supported kinds", () => {
    expect(isMediaKind("image")).toBe(true);
    expect(isMediaKind("video")).toBe(true);
    expect(isMediaKind("gif")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isMediaKind("audio")).toBe(false);
    expect(isMediaKind(undefined)).toBe(false);
    expect(isMediaKind(42)).toBe(false);
  });
});

describe("seed media", () => {
  it("only uses supported kinds", () => {
    for (const sign of atlasCurriculum.signs) {
      expect(["image", "video", "gif"]).toContain(sign.media.kind);
    }
  });

  it("marks seed assets without youtube as placeholder", () => {
    for (const sign of atlasCurriculum.signs) {
      if (sign.signLanguage === DEMO_SIGN_LANGUAGE) {
        const hasYoutube = sign.media.src.startsWith("https://www.youtube.com/embed/");
        if (!hasYoutube) {
          expect(sign.media.placeholder).toBe(true);
          expect(sign.media.src).toContain("placeholder");
        }
      }
    }
  });

  it("produces a valid presentation for every seed sign", () => {
    for (const sign of atlasCurriculum.signs) {
      const presentation = resolveMediaPresentation(sign.media, {
        slowMotion: true,
        preferSecondAngle: true,
      });
      expect(presentation.src.length).toBeGreaterThan(0);
      expect(presentation.playbackRate === 1 || presentation.playbackRate === 0.5).toBe(true);
    }
  });

  it("keeps the seed curriculum valid after a media presentation pass", () => {
    expect(atlasCurriculumSchema.safeParse(atlasCurriculum).success).toBe(true);
  });
});
