import { describe, expect, it } from "vitest";
import { atlasCurriculumSchema, type AtlasCurriculum } from "@olympe/contracts";
import { atlasCurriculum } from "./index";

function clone(curriculum: AtlasCurriculum): AtlasCurriculum {
  return structuredClone(curriculum);
}

describe("seed curriculum", () => {
  it("validates against the shared schema", () => {
    const result = atlasCurriculumSchema.safeParse(atlasCurriculum);
    expect(result.success).toBe(true);
  });

  it("ships three tracks, six lessons and fifteen signs", () => {
    expect(atlasCurriculum.tracks).toHaveLength(3);
    expect(atlasCurriculum.lessons).toHaveLength(6);
    expect(atlasCurriculum.signs).toHaveLength(15);
  });

  it("covers every exercise type", () => {
    const types = new Set(atlasCurriculum.exercises.map((exercise) => exercise.type));
    expect([...types].sort()).toEqual([
      "sign-to-word",
      "video-recognition",
      "word-to-sign",
    ]);
  });

  it("provides all three locales for every user facing string", () => {
    for (const sign of atlasCurriculum.signs) {
      for (const text of [
        sign.translations,
        sign.gestureDescription,
        sign.media.alt,
        sign.media.captions,
      ]) {
        expect(Object.keys(text).sort()).toEqual(["en", "fr", "mg"]);
        for (const locale of ["en", "fr", "mg"] as const) {
          expect(text[locale].length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("keeps every sign and every media as unvalidated draft", () => {
    for (const sign of atlasCurriculum.signs) {
      expect(sign.validatedBySigner).toBe(false);
      expect(sign.status).toBe("draft");
      expect(sign.media.placeholder).toBe(true);
    }
  });

  it("gives every exercise a text alternative for its media", () => {
    for (const exercise of atlasCurriculum.exercises) {
      expect(exercise.textAlternative.en.length).toBeGreaterThan(0);
      expect(exercise.textAlternative.fr.length).toBeGreaterThan(0);
      expect(exercise.textAlternative.mg.length).toBeGreaterThan(0);
    }
  });

  it("orders lessons inside each track from 1", () => {
    for (const track of atlasCurriculum.tracks) {
      const orders = track.lessonIds.map((lessonId) => {
        const lesson = atlasCurriculum.lessons.find((item) => item.id === lessonId);
        expect(lesson).toBeDefined();
        return lesson?.order;
      });
      expect(orders).toEqual(orders.map((_, index) => index + 1));
    }
  });

  it("opens exactly one lesson at the start", () => {
    const starters = atlasCurriculum.lessons.filter(
      (lesson) => lesson.unlockRule.type === "start",
    );
    expect(starters).toHaveLength(1);
    expect(starters[0]?.id).toBe("lesson-greetings-1");
  });
});

describe("curriculum validation failures", () => {
  it("rejects duplicate ids", () => {
    const broken = clone(atlasCurriculum);
    const firstSign = broken.signs[0];
    expect(firstSign).toBeDefined();
    broken.signs[1] = { ...broken.signs[1]!, id: firstSign!.id };

    const result = atlasCurriculumSchema.safeParse(broken);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(JSON.stringify(result.error.issues)).toContain("Duplicate id");
    }
  });

  it("rejects a sign without media", () => {
    const broken = clone(atlasCurriculum);
    const sign = broken.signs[0]!;
    // @ts-expect-error deliberately dropping a required field
    delete sign.media;

    const result = atlasCurriculumSchema.safeParse(broken);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(JSON.stringify(result.error.issues)).toContain("media");
    }
  });

  it("rejects a sign whose media source is empty", () => {
    const broken = clone(atlasCurriculum);
    const sign = broken.signs[0]!;
    sign.media = { ...sign.media, src: "" };

    const result = atlasCurriculumSchema.safeParse(broken);
    expect(result.success).toBe(false);
  });

  it("rejects a lesson unlocked by a later lesson", () => {
    const broken = clone(atlasCurriculum);
    const lesson = broken.lessons.find((item) => item.id === "lesson-greetings-1")!;
    lesson.unlockRule = { type: "lesson-completed", lessonId: "lesson-emergencies-2" };

    const result = atlasCurriculumSchema.safeParse(broken);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(JSON.stringify(result.error.issues)).toContain(
        "does not come earlier in the curriculum",
      );
    }
  });

  it("rejects an unlock rule pointing at an unknown lesson", () => {
    const broken = clone(atlasCurriculum);
    const lesson = broken.lessons.find((item) => item.id === "lesson-greetings-2")!;
    lesson.unlockRule = { type: "lesson-completed", lessonId: "lesson-nope" };

    const result = atlasCurriculumSchema.safeParse(broken);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(JSON.stringify(result.error.issues)).toContain("unknown lesson");
    }
  });

  it("rejects a lesson whose order does not match its position", () => {
    const broken = clone(atlasCurriculum);
    const lesson = broken.lessons.find((item) => item.id === "lesson-greetings-2")!;
    lesson.order = 3;

    const result = atlasCurriculumSchema.safeParse(broken);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(JSON.stringify(result.error.issues)).toContain("sits at position");
    }
  });

  it("rejects an exercise whose correct choice is not offered", () => {
    const broken = clone(atlasCurriculum);
    const exercise = broken.exercises[0]!;
    exercise.correctChoiceId = "not-a-choice";

    const result = atlasCurriculumSchema.safeParse(broken);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(JSON.stringify(result.error.issues)).toContain("is not one of the choices");
    }
  });

  it("rejects a sign claimed as validated without a signer", () => {
    const broken = clone(atlasCurriculum);
    const sign = broken.signs[0]!;
    sign.status = "validated";

    const result = atlasCurriculumSchema.safeParse(broken);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(JSON.stringify(result.error.issues)).toContain("validated by a signer");
    }
  });

  it("rejects an orphan sign that no lesson teaches", () => {
    const broken = clone(atlasCurriculum);
    const lesson = broken.lessons[0]!;
    lesson.signIds = lesson.signIds.filter((signId) => signId !== broken.signs[0]!.id);

    const result = atlasCurriculumSchema.safeParse(broken);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(JSON.stringify(result.error.issues)).toContain("not taught by any lesson");
    }
  });
});
