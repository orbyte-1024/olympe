"use client";

import { parseCommands } from "@inclusion-kit/ai/commands";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import styles from "@/app/landing-sections.module.css";
import { assistantResponseSchema, type AssistantAction } from "@/lib/assistant/contract";
import type { Locale } from "@/lib/locale";
import { getPreferences, setPreferences, TEXT_SIZES } from "@/lib/preferences";
import { setLocaleCookie } from "./LanguageSwitcher";

const SPEECH_LANG: Record<Locale, string> = { fr: "fr-FR", en: "en-US", mg: "mg-MG" };

/** Visible page text, without the header, navigation, footer and hidden decoration. */
function pageText() {
  const main = document.querySelector("main");
  if (!main) return "";
  const copy = main.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("header, nav, footer, details, script, [aria-hidden='true']").forEach((node) => node.remove());
  return copy.innerText.replace(/\s+/g, " ").trim();
}

/** Reads the page with the browser voice; returns false when speech is unavailable. */
function readPage(locale: Locale, onEnd: () => void) {
  if (!("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  // Short utterances: some browsers stop long ones after about fifteen seconds.
  const sentences = pageText().match(/[^.!?…]+[.!?…]*/g) ?? [];
  if (sentences.length === 0) return false;
  sentences.forEach((sentence, index) => {
    const utterance = new SpeechSynthesisUtterance(sentence.trim());
    utterance.lang = SPEECH_LANG[locale];
    if (index === sentences.length - 1) utterance.onend = onEnd;
    window.speechSynthesis.speak(utterance);
  });
  return true;
}

export function AssistantForm() {
  const t = useTranslations("assistant");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function stopReading() {
    window.speechSynthesis?.cancel();
    setReading(false);
  }

  /** Applies validated actions; returns a note to append when one could not run. */
  function dispatch(actions: AssistantAction[]) {
    let note = "";
    let language: Locale | null = null;
    for (const action of actions) {
      switch (action.type) {
        case "set_language":
          language = action.locale;
          break;
        case "change_text_size": {
          const index = TEXT_SIZES.indexOf(getPreferences().textSize) + action.step;
          const textSize = TEXT_SIZES[Math.min(TEXT_SIZES.length - 1, Math.max(0, index))];
          if (textSize) setPreferences({ textSize });
          break;
        }
        case "read_page":
          if (readPage(language ?? locale, () => setReading(false))) setReading(true);
          else note = t("noSpeech");
          break;
        case "stop_reading":
          stopReading();
          break;
      }
    }
    if (language && language !== locale) {
      setLocaleCookie(language);
      startTransition(() => router.refresh());
    }
    return note;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.trim();
    if (!text || busy) return;
    setBusy(true);
    setReply("");
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text.slice(0, 1000), locale }),
      });
      if (response.status === 429) {
        setReply(t("rateLimited"));
        return;
      }
      const parsed = assistantResponseSchema.safeParse(await response.json().catch(() => null));
      if (!response.ok || !parsed.success) {
        setReply(t("error"));
        return;
      }
      const note = dispatch(parsed.data.actions);
      setReply([parsed.data.reply, note].filter(Boolean).join(" "));
      setMessage("");
    } catch {
      // Offline: the same deterministic commands as the server fallback, run here.
      const actions = parseCommands(text);
      const note = dispatch(actions);
      setReply([actions.length > 0 ? t("fallbackDone") : t("unavailable"), note].filter(Boolean).join(" "));
      if (actions.length > 0) setMessage("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.assistantForm} onSubmit={submit}>
      <label className={styles.settingsField} htmlFor="assistant-message">
        <span>{t("label")}</span>
        <input
          id="assistant-message"
          className={styles.assistantInput}
          value={message}
          maxLength={1000}
          placeholder={t("placeholder")}
          autoComplete="off"
          onChange={(event) => setMessage(event.currentTarget.value)}
        />
      </label>
      <div className={styles.assistantActions}>
        <button type="submit" className={styles.assistantButton} disabled={busy}>
          {busy ? t("sending") : t("send")}
        </button>
        {reading && (
          <button type="button" className={styles.assistantButton} onClick={stopReading}>
            {t("stop")}
          </button>
        )}
      </div>
      <p className={styles.assistantReply} aria-live="polite">
        {reply}
      </p>
    </form>
  );
}
