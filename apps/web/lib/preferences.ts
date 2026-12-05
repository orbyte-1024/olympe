"use client";

import { useSyncExternalStore } from "react";

export type TextSize = "s" | "m" | "l";
export type ColorPalette = "neutral" | "protanopia" | "deuteranopia" | "tritanopia";

export type Preferences = {
  textSize: TextSize;
  contrast: boolean;
  reduceMotion: boolean;
  palette: ColorPalette;
};

const KEY = "couloir:preferences";
const DEFAULTS: Preferences = { textSize: "m", contrast: false, reduceMotion: false, palette: "neutral" };

let preferences: Preferences = DEFAULTS;
const listeners = new Set<() => void>();

function read(): Preferences {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Preferences>;
    const textSize = parsed.textSize === "s" || parsed.textSize === "l" ? parsed.textSize : "m";
    const palette =
      parsed.palette === "protanopia" ||
      parsed.palette === "deuteranopia" ||
      parsed.palette === "tritanopia"
        ? parsed.palette
        : "neutral";
    return { textSize, contrast: parsed.contrast === true, reduceMotion: parsed.reduceMotion === true, palette };
  } catch {
    return DEFAULTS;
  }
}

function apply(next: Preferences) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.text = next.textSize;
  root.dataset.contrast = next.contrast ? "high" : "normal";
  root.dataset.reduce = next.reduceMotion ? "true" : "false";
  root.dataset.palette = next.palette;
}

/** Lit les préférences de l'appareil et les applique au document. À appeler une fois au montage. */
export function initPreferences() {
  preferences = read();
  apply(preferences);
  listeners.forEach((listener) => listener());
}

export function setPreferences(patch: Partial<Preferences>) {
  preferences = { ...preferences, ...patch };
  apply(preferences);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(preferences));
  } catch {
    // Stockage indisponible (navigation privée stricte) : les réglages restent valables pour la session.
  }
  listeners.forEach((listener) => listener());
}

export function getPreferences() {
  return preferences;
}

export function reducedMotionRequested() {
  if (preferences.reduceMotion) return true;
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function usePreferences() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getPreferences,
    () => DEFAULTS,
  );
}
