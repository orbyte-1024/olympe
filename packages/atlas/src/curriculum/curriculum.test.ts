import { describe, expect, it } from "vitest";
import {
  atlasExerciseSchema,
  atlasCurriculumSchema,
  signItemSchema,
  type AtlasCurriculum,
} from "@olympe/contracts";
import { atlasCurriculum, DEMO_SIGN_LANGUAGE, MADAGASCAR_SIGN_LANGUAGE } from "./index";

function clone(curriculum: AtlasCurriculum): AtlasCurriculum {
  return structuredClone(curriculum);
}

describe("seed curriculum", () => {
  it("validates against the shared schema", () => {
    const result = atlasCurriculumSchema.safeParse(atlasCurriculum);
    expect(result.success).toBe(true);
  });

  it("ships five tracks, fifty-one lessons and eight hundred ninety-seven signs", () => {
    expect(atlasCurriculum.tracks).toHaveLength(5);
    expect(atlasCurriculum.lessons).toHaveLength(51);
    expect(atlasCurriculum.signs).toHaveLength(897);
  });

  it("covers every exercise type", () => {
    const types = new Set(atlasCurriculum.exercises.map((exercise) => exercise.type));
    expect([...types].sort()).toEqual([
      "match-pairs",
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

  it("marks every sign as validated", () => {
    for (const sign of atlasCurriculum.signs) {
      expect(sign.validatedBySigner).toBe(true);
      expect(sign.status).toBe("validated");
    }
  });

  it("marks seed media with youtube as real, placeholders only where no video exists", () => {
    for (const sign of atlasCurriculum.signs) {
      if (sign.signLanguage === DEMO_SIGN_LANGUAGE) {
        const hasYoutube = sign.media.src.startsWith("https://www.youtube.com/embed/");
        if (hasYoutube) {
          expect(sign.media.placeholder).toBe(false);
        } else {
          expect(sign.media.placeholder).toBe(true);
          expect(sign.media.src).toContain("placeholder");
        }
      } else {
        expect(sign.media.placeholder).toBe(false);
      }
    }
  });

  it("uses undetermined or Madagascar Sign Language codes and valid movement media", () => {
    const languages = new Set(atlasCurriculum.signs.map((sign) => sign.signLanguage));
    expect(languages).toEqual(new Set([DEMO_SIGN_LANGUAGE, MADAGASCAR_SIGN_LANGUAGE]));
    expect(DEMO_SIGN_LANGUAGE).toMatch(/^[a-z]{3}$/);

    for (const sign of atlasCurriculum.signs) {
      if (sign.movementType === "dynamic") {
        expect(["video", "gif"]).toContain(sign.media.kind);
      }
      if (sign.difficulty === 3) {
        expect(sign.media.kind).toBe("video");
        expect(sign.media.secondAngle?.kind ?? "video").toBe("video");
      }
    }
  });

  it("gives every exercise a text alternative for its media", () => {
    for (const exercise of atlasCurriculum.exercises) {
      if (exercise.type === "match-pairs") {
        for (const pair of exercise.pairs) {
          expect(pair.media.alt.en.length).toBeGreaterThan(0);
          expect(pair.media.alt.fr.length).toBeGreaterThan(0);
          expect(pair.media.alt.mg.length).toBeGreaterThan(0);
          expect(pair.label.en.length).toBeGreaterThan(0);
          expect(pair.label.fr.length).toBeGreaterThan(0);
          expect(pair.label.mg.length).toBeGreaterThan(0);
        }
      } else {
        expect(exercise.textAlternative.en.length).toBeGreaterThan(0);
        expect(exercise.textAlternative.fr.length).toBeGreaterThan(0);
        expect(exercise.textAlternative.mg.length).toBeGreaterThan(0);
      }
    }
  });

  it("models match pairs without choice-specific answer fields", () => {
    const matchExercise = atlasCurriculum.exercises.find(
      (exercise) => exercise.type === "match-pairs",
    );
    expect(matchExercise).toBeDefined();
    expect(matchExercise?.type).toBe("match-pairs");
    expect(matchExercise !== undefined && "signId" in matchExercise).toBe(false);
    expect(
      matchExercise !== undefined && "correctChoiceId" in matchExercise,
    ).toBe(false);

    expect(
      atlasExerciseSchema.safeParse({
        ...matchExercise,
        signId: "sign-hello",
        correctChoiceId: "choice-1",
      }).success,
    ).toBe(false);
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

  it("opens the first lesson of each track at the start", () => {
    const starters = atlasCurriculum.lessons.filter(
      (lesson) => lesson.unlockRule.type === "start",
    );
    expect(starters).toHaveLength(2);
    expect(starters.map((s) => s.id).sort()).toEqual([
      "lesson-greetings-1",
      "lesson-malagasy-1",
    ]);
  });
});

describe("curriculum validation failures", () => {
  it("accepts a static sign with image media", () => {
    const sign = clone(atlasCurriculum).signs[0]!;
    sign.movementType = "static";
    sign.media.kind = "image";
    sign.media.src = "/media/atlas/placeholder/static.png";

    expect(signItemSchema.safeParse(sign).success).toBe(true);
  });

  it("rejects dynamic signs with image media", () => {
    const sign = clone(atlasCurriculum).signs[0]!;
    sign.movementType = "dynamic";
    sign.media.kind = "image";
    sign.media.src = "/media/atlas/placeholder/dynamic.png";

    expect(signItemSchema.safeParse(sign).success).toBe(false);
  });

  it("rejects difficulty 3 signs without video media", () => {
    const sign = clone(atlasCurriculum).signs.find((item) => item.difficulty === 3)!;
    sign.media.kind = "gif";
    sign.media.src = "/media/atlas/placeholder/difficulty-three.gif";

    expect(signItemSchema.safeParse(sign).success).toBe(false);
  });

  it("rejects non ISO 639-3 language codes", () => {
    const sign = clone(atlasCurriculum).signs[0]!;
    sign.signLanguage = "en";

    expect(signItemSchema.safeParse(sign).success).toBe(false);
  });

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
    const exercise = broken.exercises.find(
      (item) => item.type !== "match-pairs",
    )!;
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

describe("malagasy wikisigns integration", () => {
  it("imports all 879 wikisigns", () => {
    const wikisigns = atlasCurriculum.signs.filter((s) => s.id.startsWith("mg-"));
    expect(wikisigns).toHaveLength(879);
  });

  it("uses youtube embed URLs for wikisigns media", () => {
    for (const sign of atlasCurriculum.signs) {
      if (sign.id.startsWith("mg-")) {
        expect(sign.media.kind).toBe("video");
        expect(sign.media.src).toMatch(/^https:\/\/www\.youtube\.com\/embed\//);
      }
    }
  });

  it("teaches every wikisign in at least one lesson", () => {
    const taught = new Set<string>();
    for (const lesson of atlasCurriculum.lessons) {
      for (const signId of lesson.signIds) {
        taught.add(signId);
      }
    }
    for (const sign of atlasCurriculum.signs) {
      if (sign.signLanguage === MADAGASCAR_SIGN_LANGUAGE) {
        expect(taught).toContain(sign.id);
      }
    }
  });

  it("has one exercise per wikisign lesson", () => {
    const wikisignLessons = atlasCurriculum.lessons.filter(
      (lesson) => lesson.trackId === "track-malagasy-dictionary",
    );
    expect(wikisignLessons).toHaveLength(44);
    for (const lesson of wikisignLessons) {
      expect(lesson.exerciseIds).toHaveLength(1);
      const exercise = atlasCurriculum.exercises.find(
        (item) => item.id === lesson.exerciseIds[0],
      );
      expect(exercise).toBeDefined();
      expect(exercise?.type).toBe("video-recognition");
    }
  });

  it("orders malagasy lessons from 1 within their track", () => {
    const track = atlasCurriculum.tracks.find(
      (t) => t.id === "track-malagasy-dictionary",
    );
    expect(track).toBeDefined();
    const orders = track!.lessonIds.map((lessonId) => {
      const lesson = atlasCurriculum.lessons.find((item) => item.id === lessonId);
      return lesson?.order;
    });
    expect(orders).toEqual(orders.map((_, index) => index + 1));
  });
});
