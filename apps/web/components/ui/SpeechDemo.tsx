"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";

const SAMPLE_TEXT =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

type PlaybackStatus = "idle" | "playing" | "paused" | "error" | "unsupported";

export function SpeechDemo() {
  const [status, setStatus] = useState<PlaybackStatus>("idle");
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const stoppingRef = useRef(false);

  useEffect(
    () => () => {
      if (utteranceRef.current && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      utteranceRef.current = null;
    },
    [],
  );

  function togglePlayback() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setStatus("unsupported");
      return;
    }

    const speech = window.speechSynthesis;
    if (status === "playing") {
      speech.pause();
      setStatus("paused");
      return;
    }
    if (status === "paused") {
      speech.resume();
      setStatus("playing");
      return;
    }

    speech.cancel();
    stoppingRef.current = false;
    const utterance = new SpeechSynthesisUtterance(SAMPLE_TEXT);
    utterance.lang = "fr-FR";
    utterance.rate = 0.96;
    utterance.onstart = () => setStatus("playing");
    utterance.onend = () => {
      utteranceRef.current = null;
      setStatus("idle");
    };
    utterance.onerror = (event) => {
      utteranceRef.current = null;
      if (stoppingRef.current || event.error === "canceled" || event.error === "interrupted") {
        stoppingRef.current = false;
        setStatus("idle");
        return;
      }
      setStatus("error");
    };

    utteranceRef.current = utterance;
    speech.speak(utterance);
    setStatus("playing");
  }

  function stopPlayback() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      stoppingRef.current = true;
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setStatus("idle");
  }

  const active = status === "playing" || status === "paused";
  const controlLabel = status === "playing"
    ? "Mettre en pause"
    : status === "paused"
      ? "Reprendre la lecture"
      : "Écouter le texte";

  return (
    <div className="flex h-full flex-col overflow-y-auto rounded-[1.65rem] bg-background px-4 pb-4 pt-7 text-foreground">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <span className="flex items-center gap-2 text-xs font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-lg border border-border">
            <Volume2 size={14} aria-hidden="true" />
          </span>
          Lorem ipsum
        </span>
        <span className="text-[0.65rem] text-muted-foreground">Dolor sit amet</span>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-3 py-5">
        <p className="text-[0.65rem] font-medium text-muted-foreground">Consectetur adipiscing</p>
        <h2 className="font-serif text-xl font-medium leading-tight tracking-tight">
          Lorem ipsum dolor sit amet
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">{SAMPLE_TEXT}</p>
        <div className="mt-1 flex flex-wrap gap-2">
          <button
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-foreground px-3 text-xs font-medium text-background transition-transform active:scale-[0.96]"
            type="button"
            onClick={togglePlayback}
          >
            {status === "playing" ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            {controlLabel}
          </button>
          {active && (
            <button
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium transition-colors hover:bg-surface-2 active:scale-[0.96]"
              type="button"
              onClick={stopPlayback}
            >
              <Square size={12} aria-hidden="true" /> Arrêter
            </button>
          )}
        </div>
        <p className="min-h-8 text-[0.65rem] leading-relaxed text-muted-foreground" role="status" aria-live="polite">
          {status === "playing" && "Lecture en cours"}
          {status === "paused" && "Lecture en pause"}
          {status === "error" && "La lecture vocale a échoué. Le texte reste disponible."}
          {status === "unsupported" && "La lecture vocale n’est pas disponible dans ce navigateur."}
        </p>
      </div>
    </div>
  );
}
