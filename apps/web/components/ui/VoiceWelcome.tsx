"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { landing } from "@/content/landing.fr";
import { cueIndexAt, resolveWelcomeAudio } from "@/lib/voice";

type Status = "idle" | "loading" | "playing" | "error";

/** Bouton d'écoute + sous-titres synchronisés. Rien ne se déclenche sans un clic. */
export function VoiceWelcome() {
  const [status, setStatus] = useState<Status>("idle");
  const [cue, setCue] = useState(-1);
  const audio = useRef<HTMLAudioElement | null>(null);
  const objectUrl = useRef<string | null>(null);
  const timer = useRef<number | null>(null);

  const stop = useCallback(() => {
    audio.current?.pause();
    audio.current = null;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setCue(-1);
    setStatus("idle");
  }, []);

  useEffect(() => stop, [stop]);

  const play = useCallback(async () => {
    if (status === "loading") return;
    if (status === "playing") {
      stop();
      return;
    }

    setStatus("loading");
    const source = await resolveWelcomeAudio(landing.voice.script);

    if (source.kind === "audio") {
      objectUrl.current = source.url;
      const element = new Audio(source.url);
      audio.current = element;
      element.addEventListener("loadedmetadata", () => {
        setStatus("playing");
        setCue(0);
      });
      element.addEventListener("timeupdate", () => {
        setCue(cueIndexAt(element.currentTime, element.duration, landing.voice.cues.length));
      });
      element.addEventListener("ended", stop);
      element.addEventListener("error", () => {
        stop();
        setStatus("error");
      });
      await element.play().catch(() => {
        stop();
        setStatus("error");
      });
      return;
    }

    if (source.kind === "speech") {
      const utterance = new SpeechSynthesisUtterance(landing.voice.script);
      utterance.lang = "fr-FR";
      utterance.rate = 0.98;
      let spoken = 0;
      const cueStarts = landing.voice.cues.map((line) => {
        const start = spoken;
        spoken += line.length;
        return start;
      });
      utterance.onstart = () => {
        setStatus("playing");
        setCue(0);
      };
      utterance.onboundary = (event) => {
        const index = cueStarts.findLastIndex((start) => start <= event.charIndex);
        if (index >= 0) setCue(index);
      };
      utterance.onend = stop;
      utterance.onerror = () => {
        stop();
        setStatus("error");
      };
      window.speechSynthesis.speak(utterance);
      return;
    }

    setStatus("error");
  }, [status, stop]);

  const label = status === "playing" ? landing.labels.stopListening : landing.labels.listen;

  return (
    <div>
      <motion.button
        type="button"
        onClick={play}
        className="btn btn-sm btn-quiet"
        aria-describedby="bienvenue-sous-titres"
        whileTap={{ scale: 0.985 }}
      >
        <span className="inline-flex h-[1.1rem] w-[1.1rem] items-center justify-center" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path d="M3 6.2h2.3L8.4 3.6v8.8L5.3 9.8H3z" strokeLinejoin="round" />
            <path d="M10.7 6a3 3 0 010 4M12.3 4.5a5.3 5.3 0 010 7" strokeLinecap="round" />
          </svg>
        </span>
        {status === "loading" ? landing.voice.preparing : label}
      </motion.button>

      <div id="bienvenue-sous-titres" className="mt-2" aria-live="polite">
        {status === "playing" && cue >= 0 && (
          <p className="border-l border-line-strong pl-3 font-ui text-[0.8125rem] leading-relaxed text-muted">
            <span className="sr-only">{landing.voice.captionsLabel} : </span>
            {landing.voice.cues[cue]}
          </p>
        )}
        {status === "error" && (
          <p className="border-l border-line-strong pl-3 font-ui text-[0.8125rem] leading-relaxed text-muted">
            {landing.voice.error}
          </p>
        )}
      </div>
    </div>
  );
}
