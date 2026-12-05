"use client";

import { useSyncExternalStore } from "react";

export type Quality = "high" | "medium" | "lite";

const ORDER: readonly Quality[] = ["lite", "medium", "high"];

/**
 * Niveau de départ, choisi une fois : connexion économe, petit appareil ou peu de mémoire
 * commencent en léger. Le moniteur de performance peut ensuite descendre d'un cran.
 */
export function detectQuality(): Quality {
  if (typeof window === "undefined") return "lite";

  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (connection?.saveData) return "lite";
  if (connection?.effectiveType && /(^|-)2g$/.test(connection.effectiveType)) return "lite";

  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;

  if (window.innerWidth < 640 || cores <= 2 || memory <= 2) return "lite";
  if (window.innerWidth < 1100 || cores <= 4 || memory <= 4) return "medium";
  return "high";
}

export function lowerQuality(current: Quality): Quality {
  return ORDER[Math.max(0, ORDER.indexOf(current) - 1)] ?? "lite";
}

// Réglage partagé avec le panneau de confort : la scène et l'interface lisent la même valeur.
let quality: Quality = "lite";
const listeners = new Set<() => void>();

export function setQuality(next: Quality) {
  if (next === quality) return;
  quality = next;
  listeners.forEach((listener) => listener());
}

export function getQuality() {
  return quality;
}

export function useQuality() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getQuality,
    () => "lite" as const,
  );
}
