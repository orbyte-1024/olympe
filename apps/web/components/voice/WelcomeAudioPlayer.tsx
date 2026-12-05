"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Captions, FileText, LoaderCircle, Pause, Play, RotateCcw } from "lucide-react";
import {
  resolveWelcomeCues,
  resolveWelcomeTranscript,
  voicePlayerLabels,
} from "@/content/voice/welcome-scripts";
import {
  SPEECH_LANGUAGES,
  activeCueIndex,
  loadVoiceManifest,
  probeAudioSource,
} from "@/lib/voice/player";
import { isVoiceLocale, type VoiceCue, type VoiceTrack } from "@/lib/voice/types";

type Props = {
  locale?: string;
  className?: string;
};

type Status = "idle" | "loading" | "playing" | "paused" | "error";
type Mode = "audio" | "speech";

const BUTTON =
  "inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-background text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-60";

export function WelcomeAudioPlayer({ locale = "fr", className }: Props) {
  const voiceLocale = isVoiceLocale(locale) ? locale : "fr";
  const labels = voicePlayerLabels[voiceLocale];
  const captionsId = useId();
  const transcriptId = useId();

  const fallbackCues = useMemo(() => resolveWelcomeCues(voiceLocale), [voiceLocale]);
  const fallbackTranscript = useMemo(() => resolveWelcomeTranscript(voiceLocale), [voiceLocale]);
  const fallbackTrack = useMemo<VoiceTrack>(
    () => ({
      locale: voiceLocale,
      audioPath: `/audio/welcome-${voiceLocale}.mp3`,
      durationMs: fallbackCues.at(-1)?.endMs ?? 0,
      sizeBytes: 0,
      sha256: "",
      cues: fallbackCues,
      transcript: fallbackTranscript,
    }),
    [fallbackCues, fallbackTranscript, voiceLocale],
  );

  const [manifestTrack, setManifestTrack] = useState<VoiceTrack | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [mode, setMode] = useState<Mode>("audio");
  const [cueIndex, setCueIndex] = useState(-1);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [transcriptOpen, setTranscriptOpen] = useState(false);

  const track = manifestTrack ?? fallbackTrack;
  const cues = track.cues;
  const cuesRef = useRef<VoiceCue[]>(cues);
  useEffect(() => {
    cuesRef.current = cues;
  }, [cues]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechTokenRef = useRef(0);
  const speechStartedRef = useRef(0);
  const speechOffsetRef = useRef(0);
  const tickRef = useRef<number | null>(null);

  const clearTick = useCallback(() => {
    if (tickRef.current !== null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }, []);

  const releaseAudio = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const stopSpeech = useCallback(() => {
    speechTokenRef.current += 1;
    speechRef.current = null;
    speechOffsetRef.current = 0;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const finish = useCallback(() => {
    clearTick();
    releaseAudio();
    stopSpeech();
    setStatus("idle");
    setCueIndex(-1);
  }, [clearTick, releaseAudio, stopSpeech]);

  useEffect(() => {
    return () => {
      clearTick();
      releaseAudio();
      stopSpeech();
    };
  }, [clearTick, releaseAudio, stopSpeech]);

  useEffect(() => {
    let active = true;
    void loadVoiceManifest().then((manifest) => {
      if (active) setManifestTrack(manifest?.tracks[voiceLocale] ?? null);
    });
    return () => {
      active = false;
    };
  }, [voiceLocale]);

  const startSpeechTick = useCallback(() => {
    clearTick();
    const update = () => {
      const elapsed = speechOffsetRef.current + (performance.now() - speechStartedRef.current);
      const index = activeCueIndex(cuesRef.current, elapsed);
      if (index >= 0) setCueIndex(index);
    };
    update();
    tickRef.current = window.setInterval(update, 200);
  }, [clearTick]);

  const playSpeech = useCallback(
    (text: string, startAtMs = 0) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setStatus("error");
        return;
      }

      clearTick();
      releaseAudio();
      window.speechSynthesis.cancel();

      const token = speechTokenRef.current + 1;
      speechTokenRef.current = token;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = SPEECH_LANGUAGES[voiceLocale];
      utterance.rate = 0.98;
      utterance.onend = () => {
        if (speechTokenRef.current === token) finish();
      };
      utterance.onerror = () => {
        if (speechTokenRef.current !== token) return;
        clearTick();
        setStatus("error");
      };

      speechRef.current = utterance;
      speechOffsetRef.current = startAtMs;
      speechStartedRef.current = performance.now();
      setMode("speech");
      setStatus("playing");
      setCueIndex(activeCueIndex(cuesRef.current, startAtMs));
      startSpeechTick();
      window.speechSynthesis.speak(utterance);
    },
    [clearTick, finish, releaseAudio, startSpeechTick, voiceLocale],
  );

  const playAudio = useCallback(async () => {
    const probe = await probeAudioSource(track.audioPath);

    if (probe.kind === "speech") {
      playSpeech(track.transcript);
      return;
    }

    const url = URL.createObjectURL(probe.blob);
    objectUrlRef.current = url;
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.preload = "auto";

    let fellBack = false;
    const fallback = () => {
      if (fellBack) return;
      fellBack = true;
      releaseAudio();
      playSpeech(track.transcript);
    };

    audio.addEventListener("timeupdate", () => {
      setCueIndex(activeCueIndex(track.cues, audio.currentTime * 1000));
    });
    audio.addEventListener("ended", finish);
    audio.addEventListener("error", fallback);

    setMode("audio");
    setStatus("playing");
    setCueIndex(0);

    try {
      await audio.play();
    } catch {
      fallback();
    }
  }, [finish, playSpeech, releaseAudio, track]);

  const start = useCallback(async () => {
    setStatus("loading");
    setCueIndex(-1);
    clearTick();

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      playSpeech(track.transcript);
      return;
    }

    try {
      await playAudio();
    } catch {
      playSpeech(track.transcript);
    }
  }, [clearTick, playAudio, playSpeech, track]);

  const toggle = useCallback(() => {
    if (status === "loading") return;

    if (status === "playing") {
      if (mode === "audio") {
        audioRef.current?.pause();
      } else {
        speechOffsetRef.current += performance.now() - speechStartedRef.current;
        clearTick();
        if ("speechSynthesis" in window) window.speechSynthesis.pause();
      }
      setStatus("paused");
      return;
    }

    if (status === "paused") {
      if (mode === "audio" && audioRef.current) {
        void audioRef.current
          .play()
          .then(() => setStatus("playing"))
          .catch(() => playSpeech(track.transcript));
        return;
      }
      if (mode === "speech" && speechRef.current && "speechSynthesis" in window) {
        window.speechSynthesis.resume();
        speechStartedRef.current = performance.now();
        startSpeechTick();
        setStatus("playing");
        return;
      }
    }

    void start();
  }, [clearTick, mode, playSpeech, start, startSpeechTick, status, track.transcript]);

  const replay = useCallback(() => {
    clearTick();
    releaseAudio();
    stopSpeech();
    setCueIndex(-1);
    void start();
  }, [clearTick, releaseAudio, start, stopSpeech]);

  const playing = status === "playing";
  const busy = status === "loading";
  const activeCue = cueIndex >= 0 ? cues[cueIndex] : undefined;

  return (
    <div className={`rounded-lg border border-border bg-card p-3 text-card-foreground ${className ?? ""}`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-label={busy ? labels.preparing : playing ? labels.pause : labels.play}
          aria-pressed={playing}
          title={playing ? labels.pause : labels.play}
          className={`${BUTTON} border-primary bg-primary text-primary-foreground hover:bg-primary/90`}
        >
          {busy ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" size={18} />
          ) : playing ? (
            <Pause aria-hidden="true" size={18} />
          ) : (
            <Play aria-hidden="true" size={18} />
          )}
        </button>

        <button
          type="button"
          onClick={replay}
          aria-label={labels.replay}
          title={labels.replay}
          className={BUTTON}
        >
          <RotateCcw aria-hidden="true" size={18} />
        </button>

        <button
          type="button"
          onClick={() => setCaptionsOn((value) => !value)}
          aria-label={captionsOn ? labels.hideCaptions : labels.showCaptions}
          aria-pressed={captionsOn}
          aria-controls={captionsId}
          title={captionsOn ? labels.hideCaptions : labels.showCaptions}
          className={`${BUTTON} ${captionsOn ? "bg-secondary" : ""}`}
        >
          <Captions aria-hidden="true" size={18} />
        </button>

        <button
          type="button"
          onClick={() => setTranscriptOpen((value) => !value)}
          aria-label={transcriptOpen ? labels.hideTranscript : labels.showTranscript}
          aria-expanded={transcriptOpen}
          aria-controls={transcriptId}
          title={transcriptOpen ? labels.hideTranscript : labels.showTranscript}
          className={`${BUTTON} ${transcriptOpen ? "bg-secondary" : ""}`}
        >
          <FileText aria-hidden="true" size={18} />
        </button>

        {busy && (
          <span className="font-sans text-xs text-muted-foreground" role="status">
            {labels.preparing}
          </span>
        )}
      </div>

      <p
        id={captionsId}
        aria-live={captionsOn ? "polite" : "off"}
        aria-atomic={true}
        className={
          captionsOn
            ? "mt-3 min-h-[2.5rem] border-l border-border pl-3 text-sm leading-relaxed text-foreground"
            : "sr-only"
        }
      >
        {status === "error" ? (
          labels.error
        ) : activeCue ? (
          <>
            <span className="sr-only">{labels.captions}: </span>
            {activeCue.text}
          </>
        ) : null}
      </p>

      <div id={transcriptId} hidden={!transcriptOpen} className="mt-3 border-t border-border pt-3">
        <p className="font-sans text-[0.6875rem] uppercase tracking-[0.14em] text-muted-foreground">
          {labels.transcript}
        </p>
        <ol className="mt-2 space-y-1.5">
          {cues.map((cue, index) => (
            <li
              key={`${cue.startMs}-${index}`}
              aria-current={index === cueIndex ? "true" : undefined}
              className={
                index === cueIndex
                  ? "rounded-sm border-l-2 border-primary bg-secondary px-2 py-1 text-sm text-foreground"
                  : "border-l-2 border-transparent px-2 py-1 text-sm text-muted-foreground"
              }
            >
              {cue.text}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
