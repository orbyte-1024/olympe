"use client";

import { useRef } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { SlidersHorizontal } from "lucide-react";
import styles from "@/app/landing-sections.module.css";
import { AssistantForm } from "./AssistantForm";
import { isProfileOn, toggleProfile, type ProfileId } from "@/lib/accessibility-profiles";
import { setProfileNotes, useProfileNotes } from "@/lib/profile-notes";
import { DEFAULTS, setPreferences, TEXT_SIZES, usePreferences, type ColorPalette, type TextSize } from "@/lib/preferences";

const PROFILE_IDS: ProfileId[] = ["lowVision", "dyslexia", "motion"];
const PALETTES: ColorPalette[] = ["neutral", "protanopia", "deuteranopia", "tritanopia"];
const SIZE_LABELS: Record<TextSize, "small" | "regular" | "large"> = { s: "small", m: "regular", l: "large" };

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
        {/* A visible word: an icon alone hides the panel from people who do not know it. */}
        <span className={styles.settingsSummaryLabel} aria-hidden="true">{t("short")}</span>
      </summary>
      <div className={styles.settingsInner}>
        <div className={styles.settingsHeader}>
          <p className={styles.settingsTitle}>{t("open")}</p>
          <button
            type="button"
            className={styles.settingsClose}
            onClick={() => {
              if (!settingsRef.current) return;
              settingsRef.current.open = false;
              settingsRef.current.querySelector("summary")?.focus();
            }}
          >
            {t("hide")}
          </button>
        </div>

        <fieldset className={styles.settingsGroup}>
          <legend className={styles.settingsLegend}>{t("profiles")}</legend>
          <div className={styles.choices}>
            {PROFILE_IDS.map((id) => {
              const on = isProfileOn(preferences, id);
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  className={styles.profileButton}
                  onClick={() => setPreferences(toggleProfile(preferences, id))}
                >
                  {t(`profile.${id}`)}
                </button>
              );
            })}
          </div>
          <p className={styles.settingsHint}>
            {t("signHint")}{" "}
            <Link href="/atlas" className={styles.settingsLink}>
              {t("signLink")}
            </Link>
          </p>
        </fieldset>

        <fieldset className={styles.settingsGroup}>
          <legend className={styles.settingsLegend}>{t("textSize")}</legend>
          <div className={styles.choices}>
            {TEXT_SIZES.map((size) => (
              <label key={size} className={styles.choice}>
                <input
                  type="radio"
                  name="accessibility-text-size"
                  value={size}
                  checked={preferences.textSize === size}
                  onChange={() => setPreferences({ textSize: size })}
                />
                <span data-size={size}>{t(SIZE_LABELS[size])}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.settingsGroup}>
          <legend className={styles.settingsLegend}>{t("palette")}</legend>
          <div className={styles.choices}>
            {PALETTES.map((palette) => (
              <label key={palette} className={styles.choice}>
                <input
                  type="radio"
                  name="accessibility-palette"
                  value={palette}
                  checked={preferences.palette === palette}
                  onChange={() => setPreferences({ palette })}
                />
                <span>{t(palette)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={styles.settingsControls}>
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
        </div>
        <button type="button" className={styles.settingsReset} onClick={() => setPreferences(DEFAULTS)}>
          {t("reset")}
        </button>
        <AssistantForm />
      </div>
    </details>
  );
}
