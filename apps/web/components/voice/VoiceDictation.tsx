"use client";

import { Mic, Square } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { createApiClient } from "@olympe/contracts";
import styles from "@/app/landing-sections.module.css";
import {
  formatSeconds,
  insertTranscript,
  MAX_RECORDING_MS,
  startRecording,
  transcribeAudio,
  dictationError,
  undoInsertion,
  type DictationError,
  type Insertion,
  type Recording,
} from "@/lib/voice/dictation";

// Same origin, one attempt: the user is waiting and can record again.
const api = createApiClient({ baseUrl: "", retries: 0, timeoutMs: 30_000 });

type Status = "idle" | "recording" | "transcribing" | "preview";

type Props = {
  /** id of the input or textarea the dictation fills; focus returns there after insert or undo. */
  inputId: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
};

/**
 * Record → stop → edit the transcript → insert, with undo of the last insertion.
 * The text field stays fully usable with the keyboard whatever happens to the microphone.
 */
export function VoiceDictation({ inputId, value, onChange, maxLength }: Props) {
  const t = useTranslations("dictation");
  const locale = useLocale();
  const previewId = useId();
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<DictationError | null>(null);
  const [preview, setPreview] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [undo, setUndo] = useState<Insertion | null>(null);
  const recording = useRef<Recording | null>(null);
  const previewRef = useRef<HTMLTextAreaElement>(null);

  // Leaving the page mid-recording releases the microphone and drops the audio.
  useEffect(() => () => recording.current?.cancel(), []);

  useEffect(() => {
    if (status !== "recording") return;
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (status === "preview") previewRef.current?.focus();
  }, [status]);

  const focusInput = () => document.getElementById(inputId)?.focus();

  async function stop() {
    const current = recording.current;
    if (!current) return;
    recording.current = null;
    setStatus("transcribing");
    const audio = await current.stop();
    const result = await transcribeAudio(audio, locale, api.transcribe);
    if ("text" in result) {
      setPreview(result.text);
      setStatus("preview");
    } else {
      setError(result.error);
      setStatus("idle");
    }
  }

  async function record() {
    setError(null);
    setPreview("");
    setSeconds(0);
    try {
      recording.current = await startRecording({ onLimit: () => void stop() });
      setStatus("recording");
    } catch (failure) {
      setError((failure as Error).name === "Unsupported" ? "unsupported" : dictationError(failure));
    }
  }

  function insert() {
    const after = insertTranscript(value, preview, maxLength);
    setUndo({ before: value, after });
    onChange(after);
    setPreview("");
    setStatus("idle");
    focusInput();
  }

  function discard() {
    setPreview("");
    setStatus("idle");
    focusInput();
  }

  function undoInsert() {
    const before = undoInsertion(value, undo);
    if (before === null) return;
    onChange(before);
    setUndo(null);
    focusInput();
  }

  const isRecording = status === "recording";
  const canUndo = undoInsertion(value, undo) !== null;
  const announcement = isRecording
    ? t("recording", { limit: formatSeconds(MAX_RECORDING_MS / 1000) })
    : status === "transcribing"
      ? t("transcribing")
      : status === "preview"
        ? t("previewReady")
        : error
          ? t(`errors.${error}`)
          : "";

  return (
    <div className={styles.dictation}>
      <div className={styles.assistantActions}>
        <button
          type="button"
          className={styles.assistantButton}
          aria-pressed={isRecording}
          aria-controls={inputId}
          disabled={status === "transcribing"}
          data-recording={isRecording || undefined}
          onClick={() => void (isRecording ? stop() : record())}
        >
          {isRecording ? <Square aria-hidden="true" size={14} /> : <Mic aria-hidden="true" size={14} />}{" "}
          {isRecording ? t("stop") : t("record")}
        </button>
        {/* Visible timer; the live region below announces the state once instead of every second. */}
        {isRecording && (
          <span className={styles.dictationTimer} aria-hidden="true">
            {formatSeconds(seconds)} / {formatSeconds(MAX_RECORDING_MS / 1000)}
          </span>
        )}
        {canUndo && (
          <button type="button" className={styles.assistantButton} onClick={undoInsert}>
            {t("undo")}
          </button>
        )}
      </div>

      {status === "preview" && (
        <div className={styles.dictationPreview}>
          <label className={styles.settingsField} htmlFor={previewId}>
            <span>{t("preview")}</span>
            <textarea
              ref={previewRef}
              id={previewId}
              className={styles.assistantInput}
              rows={3}
              value={preview}
              maxLength={maxLength}
              onChange={(event) => setPreview(event.currentTarget.value)}
            />
          </label>
          <div className={styles.assistantActions}>
            <button type="button" className={styles.assistantButton} disabled={!preview.trim()} onClick={insert}>
              {t("insert")}
            </button>
            <button type="button" className={styles.assistantButton} onClick={discard}>
              {t("discard")}
            </button>
          </div>
        </div>
      )}

      <p className={styles.assistantReply} role={error ? "alert" : undefined} aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
