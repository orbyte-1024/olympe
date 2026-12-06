"use client";

import { useSyncExternalStore } from "react";
import { PREFERENCES_KEY } from "./preferences-script";

export type TextSize = "s" | "m" | "l";
export type ColorPalette = "neutral" | "protanopia" | "deuteranopia" | "tritanopia";

/**
 * Reading comfort profile. Kept flat and free of personal or health data so it can be
 * synced as-is to an account later.
 */
export type Preferences = {
  textSize: TextSize;
  contrast: boolean;
  reduceMotion: boolean;
  dyslexiaFont: boolean;
  palette: ColorPalette;
};

export const TEXT_SIZES: readonly TextSize[] = ["s", "m", "l"];

const KEY = PREFERENCES_KEY;
export const DEFAULTS: Preferences = { textSize: "m", contrast: false, reduceMotion: false, dyslexiaFont: false, palette: "neutral" };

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
    return {
      textSize,
      contrast: parsed.contrast === true,
      reduceMotion: parsed.reduceMotion === true,
      dyslexiaFont: parsed.dyslexiaFont === true,
      palette,
    };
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
  root.dataset.dyslexia = next.dyslexiaFont ? "true" : "false";
  root.dataset.palette = next.palette;
}

/** Reads the stored preferences and applies them to the document. Call once on mount. */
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
    // Storage unavailable (strict private browsing): settings still apply for this session.
  }
  listeners.forEach((listener) => listener());
}

export function getPreferences() {
  return preferences;
}

export function subscribePreferences(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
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

function subscribeSystemMotion(listener: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/** True when the system or the reading comfort panel asks for less motion. */
export function useReducedMotionPreference() {
  const preferences = usePreferences();
  const system = useSyncExternalStore(
    subscribeSystemMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  return preferences.reduceMotion || system;
}
