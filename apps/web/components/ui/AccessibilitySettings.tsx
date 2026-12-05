"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { SlidersHorizontal } from "lucide-react";
import styles from "@/app/landing-sections.module.css";
import { AssistantForm } from "./AssistantForm";
import { VoiceDictation } from "@/components/voice/VoiceDictation";
import { setProfileNotes, useProfileNotes } from "@/lib/profile-notes";
import { setPreferences, usePreferences, type ColorPalette, type TextSize } from "@/lib/preferences";

function parseTextSize(value: string): TextSize | null {
  return value === "s" || value === "m" || value === "l" ? value : null;
}

function parsePalette(value: string): ColorPalette | null {
  switch (value) {
    case "neutral":
    case "protanopia":
    case "deuteranopia":
    case "tritanopia":
      return value;
    default:
      return null;
  }
}

/** Opens the panel and focuses its toggle; used by in-page links and the assistant. */
export function openComfortPanel() {
  const settings = document.querySelector<HTMLDetailsElement>('[data-settings-bar="true"]');
  if (!settings) return;
  settings.open = true;
  settings.querySelector("summary")?.focus();
}

export function AccessibilitySettings() {
  const t = useTranslations("hero.comfort");
  const tNotes = useTranslations("profileNotes");
  const preferences = usePreferences();
  const notes = useProfileNotes();
  const settingsRef = useRef<HTMLDetailsElement>(null);

  return (
    <details
      ref={settingsRef}
      className={styles.settingsBar}
      data-settings-bar="true"
      aria-label={t("open")}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !settingsRef.current?.open) return;
        event.preventDefault();
        settingsRef.current.open = false;
        settingsRef.current.querySelector("summary")?.focus();
      }}
    >
      <summary className={styles.settingsSummary} aria-label={t("open")}>
        <SlidersHorizontal aria-hidden="true" size={18} />
        <span className={styles.visuallyHidden}>{t("open")}</span>
      </summary>
      <div className={styles.settingsInner}>
        <p className={styles.settingsTitle}>{t("open")}</p>
        <div className={styles.settingsControls}>
          <label className={styles.settingsField} htmlFor="accessibility-palette">
            <span>{t("palette")}</span>
            <select
              id="accessibility-palette"
              value={preferences.palette}
              onChange={(event) => {
                const palette = parsePalette(event.currentTarget.value);
                if (palette) setPreferences({ palette });
              }}
            >
              <option value="neutral">{t("neutral")}</option>
              <option value="protanopia">{t("protanopia")}</option>
              <option value="deuteranopia">{t("deuteranopia")}</option>
              <option value="tritanopia">{t("tritanopia")}</option>
            </select>
          </label>

          <label className={styles.settingsField} htmlFor="accessibility-text-size">
            <span>{t("textSize")}</span>
            <select
              id="accessibility-text-size"
              value={preferences.textSize}
              onChange={(event) => {
                const textSize = parseTextSize(event.currentTarget.value);
                if (textSize) setPreferences({ textSize });
              }}
            >
              <option value="s">{t("small")}</option>
              <option value="m">{t("regular")}</option>
              <option value="l">{t("large")}</option>
            </select>
          </label>

          <label className={styles.contrastSetting}>
            <input
              type="checkbox"
              checked={preferences.contrast}
              onChange={(event) => setPreferences({ contrast: event.currentTarget.checked })}
            />
            <span>{t("contrast")}</span>
          </label>

          <label className={styles.contrastSetting}>
            <input
              type="checkbox"
              checked={preferences.reduceMotion}
              onChange={(event) => setPreferences({ reduceMotion: event.currentTarget.checked })}
            />
            <span>{t("reducedMotion")}</span>
          </label>

          <label className={styles.contrastSetting}>
            <input
              type="checkbox"
              checked={preferences.dyslexiaFont}
              onChange={(event) => setPreferences({ dyslexiaFont: event.currentTarget.checked })}
            />
            <span>{t("dyslexia")}</span>
          </label>
        </div>
        <div className={styles.dictation}>
          <label className={styles.settingsField} htmlFor="profile-notes">
            <span>{tNotes("label")}</span>
            <textarea
              id="profile-notes"
              className={styles.assistantInput}
              rows={3}
              maxLength={500}
              value={notes}
              aria-describedby="profile-notes-hint"
              onChange={(event) => setProfileNotes(event.currentTarget.value)}
            />
          </label>
          <p id="profile-notes-hint" className={styles.assistantReply}>
            {tNotes("hint")}
          </p>
          <VoiceDictation inputId="profile-notes" value={notes} onChange={setProfileNotes} maxLength={500} />
        </div>
        <AssistantForm />
      </div>
    </details>
  );
}
