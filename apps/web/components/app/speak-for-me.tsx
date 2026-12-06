"use client";

import { Maximize2, MessageSquareText, Volume2, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { SPEECH_LANGUAGES } from "@/lib/voice/player";
import { VOICE_LOCALES, type VoiceLocale } from "@/lib/voice/types";
import { focusRing, surface } from "./app-hub";

/** The device voice when it speaks this language, otherwise the server voice; false when neither works. */
async function sayAloud(text: string, language: VoiceLocale): Promise<boolean> {
  const tag = SPEECH_LANGUAGES[language];
  const synth = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
  const voice = synth?.getVoices().find((item) => item.lang.toLowerCase().startsWith(tag.slice(0, 2)));
  if (synth && voice) {
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = tag;
    synth.speak(utterance);
    return true;
  }
  try {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) return false;
    const url = URL.createObjectURL(await response.blob());
    const audio = new Audio(url);
    audio.addEventListener("ended", () => URL.revokeObjectURL(url), { once: true });
    await audio.play();
    return true;
  } catch {
    return false;
  }
}

/** Type a sentence, then have it spoken, or show it in large type to the person in front of you. */
export function SpeakForMe() {
  const t = useTranslations("appHub.speak");
  const locale = useLocale();
  const language = VOICE_LOCALES.find((item) => item === locale) ?? "fr";
  const [text, setText] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const showRef = useRef<HTMLButtonElement>(null);
  const phrases = t.raw("phrases") as string[];

  useEffect(() => {
    if (shown === null) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown]);

  function close() {
    setShown(null);
    showRef.current?.focus();
  }

  async function say(sentence: string) {
    const trimmed = sentence.trim();
    if (!trimmed) return;
    setUnavailable(!(await sayAloud(trimmed.slice(0, 900), language)));
  }

  return (
    <section aria-labelledby="speak-title" className={surface}>
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-rose text-ink">
          <MessageSquareText aria-hidden="true" className="size-7" />
        </span>
        <h2 id="speak-title" className="text-2xl font-semibold">
          {t("title")}
        </h2>
      </div>
      <p className="mt-3 text-lg text-muted-foreground">{t("lead")}</p>

      <label htmlFor="speak-text" className="mt-6 block text-base">
        {t("label")}
      </label>
      <textarea
        id="speak-text"
        rows={3}
        maxLength={900}
        value={text}
        placeholder={t("placeholder")}
        onChange={(event) => setText(event.currentTarget.value)}
        className={`mt-1.5 w-full resize-none rounded-2xl border border-border bg-background p-4 text-xl leading-snug ${focusRing}`}
      />

      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          disabled={!text.trim()}
          onClick={() => void say(text)}
          className={`inline-flex min-h-14 flex-1 items-center justify-center gap-3 rounded-2xl bg-brand px-6 text-lg font-semibold text-brand-foreground disabled:opacity-50 ${focusRing}`}
        >
          <Volume2 aria-hidden="true" className="size-5" />
          {t("say")}
        </button>
        <button
          ref={showRef}
          type="button"
          disabled={!text.trim()}
          onClick={() => setShown(text.trim())}
          className={`inline-flex min-h-14 flex-1 items-center justify-center gap-3 rounded-2xl border border-border bg-background px-6 text-lg font-semibold disabled:opacity-50 ${focusRing}`}
        >
          <Maximize2 aria-hidden="true" className="size-5" />
          {t("show")}
        </button>
      </div>
      {unavailable && (
        <p role="status" className="mt-3 text-base text-muted-foreground">
          {t("unavailable")}
        </p>
      )}

      <h3 className="mt-7 text-base text-muted-foreground">{t("quick")}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {phrases.map((phrase) => (
          <li key={phrase}>
            <button
              type="button"
              onClick={() => {
                setText(phrase);
                void say(phrase);
              }}
              className={`min-h-11 rounded-full border border-border bg-background px-4 text-base ${focusRing}`}
            >
              {phrase}
            </button>
          </li>
        ))}
      </ul>

      {shown !== null && (
        <div role="dialog" aria-modal="true" aria-label={t("show")} className="fixed inset-0 z-[200] flex flex-col bg-background p-6">
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className={`ml-auto inline-flex min-h-14 items-center gap-2 rounded-2xl border border-border px-5 text-lg font-semibold ${focusRing}`}
          >
            <X aria-hidden="true" className="size-5" />
            {t("close")}
          </button>
          <p className="m-auto max-w-5xl text-center text-[clamp(2.5rem,8vw,6.5rem)] font-semibold leading-tight text-balance">{shown}</p>
        </div>
      )}
    </section>
  );
}
