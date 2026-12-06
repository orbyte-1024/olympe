"use client";

import { Captions, Mic, Square, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createApiClient } from "@olympe/contracts";
import { appendCaption, CAPTION_SLICE_MS } from "@/lib/live-captions";
import { dictationError, startRecording, transcribeAudio, type DictationError, type Recording } from "@/lib/voice/dictation";
import { VOICE_LOCALES, type VoiceLocale } from "@/lib/voice/types";
import { focusRing, surface } from "./app-hub";

const api = createApiClient({ baseUrl: "", retries: 0, timeoutMs: 30_000 });
type CaptionError = Exclude<DictationError, "empty" | "too_large">;
const LANGUAGE_NAMES: Record<VoiceLocale, string> = { fr: "Français", mg: "Malagasy", en: "English" };

/** Records short slices back to back and shows each transcribed slice as soon as it arrives. */
export function LiveCaptions() {
  const t = useTranslations("appHub.captions");
  const locale = useLocale();
  const [language, setLanguage] = useState<VoiceLocale>(VOICE_LOCALES.find((item) => item === locale) ?? "fr");
  const [running, setRunning] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const [error, setError] = useState<CaptionError | null>(null);
  const active = useRef(false);
  const recording = useRef<Recording | null>(null);
  const wake = useRef<(() => void) | null>(null);
  const box = useRef<HTMLDivElement>(null);

  // Leaving the page releases the microphone.
  useEffect(
    () => () => {
      active.current = false;
      wake.current?.();
      recording.current?.cancel();
    },
    [],
  );

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [lines]);

  function stop() {
    active.current = false;
    wake.current?.();
    setRunning(false);
  }

  function fail(reason: DictationError) {
    if (reason === "empty") return;
    stop();
    setError(reason === "too_large" ? "failed" : reason);
  }

  async function run(spoken: VoiceLocale) {
    while (active.current) {
      try {
        recording.current = await startRecording({ maxMs: CAPTION_SLICE_MS * 2 });
      } catch (reason) {
        fail(dictationError(reason));
        return;
      }
      await new Promise<void>((resolve) => {
        wake.current = resolve;
        setTimeout(resolve, CAPTION_SLICE_MS);
      });
      const audio = await recording.current.stop();
      recording.current = null;
      // Near-empty slices are silence: not worth a request.
      if (audio.size < 1500) continue;
      void transcribeAudio(audio, spoken, api.transcribe).then((result) => {
        if ("text" in result) setLines((current) => appendCaption(current, result.text));
        else fail(result.error);
      });
    }
  }

  function start() {
    setError(null);
    active.current = true;
    setRunning(true);
    void run(language);
  }

  return (
    <section aria-labelledby="captions-title" className={`${surface} flex flex-col`}>
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-lagoon text-ink">
          <Captions aria-hidden="true" className="size-7" />
        </span>
        <h2 id="captions-title" className="text-2xl font-semibold">
          {t("title")}
        </h2>
      </div>
      <p className="mt-3 text-lg text-muted-foreground">{t("lead")}</p>

      <div className="mt-6 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-base">
          {t("language")}
          <select
            value={language}
            disabled={running}
            onChange={(event) => setLanguage(event.currentTarget.value as VoiceLocale)}
            className={`min-h-14 rounded-2xl border border-border bg-background px-4 text-lg disabled:opacity-60 ${focusRing}`}
          >
            {VOICE_LOCALES.map((item) => (
              <option key={item} value={item}>
                {LANGUAGE_NAMES[item]}
              </option>
            ))}
          </select>
        </label>
        {running ? (
          <button type="button" onClick={stop} className={`inline-flex min-h-14 flex-1 items-center justify-center gap-3 rounded-2xl bg-foreground px-6 text-lg font-semibold text-background ${focusRing}`}>
            <Square aria-hidden="true" className="size-5 fill-current" />
            {t("stop")}
          </button>
        ) : (
          <button type="button" onClick={start} className={`inline-flex min-h-14 flex-1 items-center justify-center gap-3 rounded-2xl bg-brand px-6 text-lg font-semibold text-brand-foreground ${focusRing}`}>
            <Mic aria-hidden="true" className="size-5" />
            {t("start")}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl border border-destructive/40 px-4 py-3 text-base">
          {t(`errors.${error}`)}
        </p>
      )}

      <div
        ref={box}
        role="log"
        aria-live="polite"
        aria-label={t("title")}
        className="mt-5 min-h-64 flex-1 overflow-y-auto rounded-2xl bg-background p-5 lg:max-h-[24rem]"
      >
        {lines.length === 0 ? (
          <p className="text-xl text-muted-foreground">{running ? t("listening") : t("empty")}</p>
        ) : (
          lines.map((line, index) => (
            <p
              key={index}
              className={`text-2xl font-semibold leading-snug sm:text-3xl ${index === lines.length - 1 ? "" : "text-muted-foreground"}`}
            >
              {line}
            </p>
          ))
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-base text-muted-foreground" aria-hidden={!running}>
          {running && (
            <span className="inline-flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-destructive motion-safe:animate-pulse" />
              {t("listening")}
            </span>
          )}
        </p>
        {lines.length > 0 && (
          <button type="button" onClick={() => setLines([])} className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-base ${focusRing}`}>
            <Trash2 aria-hidden="true" className="size-4" />
            {t("clear")}
          </button>
        )}
      </div>
    </section>
  );
}
