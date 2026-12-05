"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Volume2, VolumeX } from "lucide-react";
import styles from "./inclusion-hero.module.css";

type Props = {
  locale: string;
};

type VisitKind = "first-visit" | "registered";

const RECORDINGS: Record<VisitKind, readonly string[]> = {
  "first-visit": [1, 2, 3].map((number) => `/audio/inclusion-hero/first-visit-${number}.mp3`),
  registered: [1, 2, 3].map((number) => `/audio/inclusion-hero/registered-${number}.mp3`),
};

const LANGUAGES: Record<string, string> = {
  fr: "fr-FR",
  mg: "mg-MG",
  en: "en",
};

async function findCachedRecording(locale: string, kind: VisitKind) {
  if (!("caches" in window)) return null;

  const candidates = [...RECORDINGS[kind]]
    .map((path) => path.replace("/audio/inclusion-hero/", `/audio/inclusion-hero/${locale}/`))
    .sort(() => Math.random() - 0.5);

  for (const path of candidates) {
    const response = await caches.match(path);
    if (response) return URL.createObjectURL(await response.blob());
  }

  return null;
}

export function WelcomeVoice({ locale }: Props) {
  const t = useTranslations("hero.voice");
  const [muted, setMuted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const mutedRef = useRef(false);
  const startedRef = useRef(false);
  const pendingRef = useRef(false);
  const attemptRef = useRef(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    utteranceRef.current = null;
    startedRef.current = false;
    attemptRef.current = false;
  }, []);

  const start = useCallback(async () => {
    if (mutedRef.current || attemptRef.current || startedRef.current) return;
    attemptRef.current = true;

    let kind: VisitKind = "first-visit";
    try {
      kind = window.localStorage.getItem("inclusion-hero:registered") === "true"
        ? "registered"
        : "first-visit";
    } catch {
      kind = "first-visit";
    }

    try {
      const cachedUrl = await findCachedRecording(locale, kind);
      if (mutedRef.current) {
        if (cachedUrl) URL.revokeObjectURL(cachedUrl);
        attemptRef.current = false;
        return;
      }

      if (cachedUrl) {
        const audio = new Audio(cachedUrl);
        audioRef.current = audio;
        urlRef.current = cachedUrl;
        audio.addEventListener("ended", () => {
          startedRef.current = false;
          attemptRef.current = false;
        });
        audio.addEventListener("error", () => {
          startedRef.current = false;
          attemptRef.current = false;
          pendingRef.current = true;
        });
        await audio.play();
        startedRef.current = true;
        pendingRef.current = false;
        attemptRef.current = false;
        setUnavailable(false);
        return;
      }
    } catch {
      audioRef.current?.pause();
      audioRef.current = null;
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }

    if (!("speechSynthesis" in window)) {
      attemptRef.current = false;
      pendingRef.current = false;
      setUnavailable(true);
      return;
    }

    const script = kind === "registered" ? t("returning") : t("firstVisit");
    const utterance = new SpeechSynthesisUtterance(script);
    utterance.lang = LANGUAGES[locale] ?? locale;
    utterance.rate = 0.96;
    utterance.onstart = () => {
      startedRef.current = true;
      attemptRef.current = false;
      pendingRef.current = false;
      setUnavailable(false);
    };
    utterance.onend = () => {
      startedRef.current = false;
      attemptRef.current = false;
    };
    utterance.onerror = () => {
      startedRef.current = false;
      attemptRef.current = false;
      pendingRef.current = true;
    };
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [locale, t]);

  useEffect(() => {
    mutedRef.current = muted;
    if (muted) stop();
  }, [muted, stop]);

  useEffect(() => {
    const resumeAfterGesture = () => {
      if (pendingRef.current && !mutedRef.current) void start();
    };
    const startFrame = window.requestAnimationFrame(() => void start());

    window.addEventListener("pointerdown", resumeAfterGesture);
    window.addEventListener("keydown", resumeAfterGesture);

    return () => {
      window.cancelAnimationFrame(startFrame);
      window.removeEventListener("pointerdown", resumeAfterGesture);
      window.removeEventListener("keydown", resumeAfterGesture);
      stop();
    };
  }, [start, stop]);

  const toggle = () => {
    if (muted) {
      setMuted(false);
      mutedRef.current = false;
      setUnavailable(false);
      void start();
    } else {
      mutedRef.current = true;
      setMuted(true);
    }
  };

  return (
    <>
      <button
        type="button"
        className={styles.iconButton}
        onClick={toggle}
        aria-label={muted ? t("unmute") : t("mute")}
        aria-pressed={muted}
      >
        {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
      </button>
      <span className={styles.srOnly} aria-live="polite">
        {unavailable ? t("unavailable") : ""}
      </span>
    </>
  );
}
