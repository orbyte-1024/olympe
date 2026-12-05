"use client";

import { useSyncExternalStore } from "react";

// Source unique de la progression : GSAP l'écrit, la scène 3D et l'interface la lisent.
type ScrollState = { progress: number; activeIndex: number };

let state: ScrollState = { progress: 0, activeIndex: 0 };
const listeners = new Set<() => void>();

export function setScroll(progress: number, activeIndex: number) {
  const changed = activeIndex !== state.activeIndex;
  state = { progress, activeIndex };
  // La scène lit `progress` dans useFrame : inutile de re-rendre l'interface à chaque pixel.
  if (changed) listeners.forEach((listener) => listener());
}

export function getProgress() {
  return state.progress;
}

export function getActiveIndex() {
  return state.activeIndex;
}

export function subscribeScroll(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useActiveIndex() {
  return useSyncExternalStore(subscribeScroll, getActiveIndex, () => 0);
}
