"use client";

import { useRef } from "react";
import { SlidersHorizontal } from "lucide-react";
import styles from "@/app/landing-sections.module.css";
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
  const preferences = usePreferences();
  const settingsRef = useRef<HTMLDetailsElement>(null);

  return (
    <details
      ref={settingsRef}
      className={styles.settingsBar}
      data-settings-bar="true"
      aria-label="Réglages d’accessibilité"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !settingsRef.current?.open) return;
        event.preventDefault();
        settingsRef.current.open = false;
        settingsRef.current.querySelector("summary")?.focus();
      }}
    >
      <summary className={styles.settingsSummary} aria-label="Réglages d’accessibilité">
        <SlidersHorizontal aria-hidden="true" size={18} />
        <span className={styles.visuallyHidden}>Réglages d’accessibilité</span>
      </summary>
      <div className={styles.settingsInner}>
        <p className={styles.settingsTitle}>Réglages d’accessibilité</p>
        <div className={styles.settingsControls}>
          <label className={styles.settingsField} htmlFor="accessibility-palette">
            <span>Palette daltonisme</span>
            <select
              id="accessibility-palette"
              value={preferences.palette}
              onChange={(event) => {
                const palette = parsePalette(event.currentTarget.value);
                if (palette) setPreferences({ palette });
              }}
            >
              <option value="neutral">Standard</option>
              <option value="protanopia">Protanopie</option>
              <option value="deuteranopia">Deutéranopie</option>
              <option value="tritanopia">Tritanopie</option>
            </select>
          </label>

          <label className={styles.settingsField} htmlFor="accessibility-text-size">
            <span>Taille du texte</span>
            <select
              id="accessibility-text-size"
              value={preferences.textSize}
              onChange={(event) => {
                const textSize = parseTextSize(event.currentTarget.value);
                if (textSize) setPreferences({ textSize });
              }}
            >
              <option value="s">Petite</option>
              <option value="m">Normale</option>
              <option value="l">Grande</option>
            </select>
          </label>

          <label className={styles.contrastSetting}>
            <input
              type="checkbox"
              checked={preferences.contrast}
              onChange={(event) => setPreferences({ contrast: event.currentTarget.checked })}
            />
            <span>Contraste élevé</span>
          </label>

          <label className={styles.contrastSetting}>
            <input
              type="checkbox"
              checked={preferences.reduceMotion}
              onChange={(event) => setPreferences({ reduceMotion: event.currentTarget.checked })}
            />
            <span>Réduire les animations</span>
          </label>

          <label className={styles.contrastSetting}>
            <input
              type="checkbox"
              checked={preferences.dyslexiaFont}
              onChange={(event) => setPreferences({ dyslexiaFont: event.currentTarget.checked })}
            />
            <span>Police adaptée à la dyslexie</span>
          </label>
        </div>
      </div>
    </details>
  );
}
