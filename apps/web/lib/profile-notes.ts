"use client";

import { useSyncExternalStore } from "react";

// Free text may hold personal details, so it stays in this browser only: apart from the
// preferences that may be synced to an account, never sent to the server or the assistant.
const KEY = "couloir:profile-notes";
const listeners = new Set<() => void>();
let memory: string | null = null;

function read() {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function setProfileNotes(value: string) {
  memory = value;
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // Storage unavailable: notes last for this session only.
  }
  listeners.forEach((listener) => listener());
}

export function useProfileNotes() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => "",
  );
}
