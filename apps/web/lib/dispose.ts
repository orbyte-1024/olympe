"use client";

import { useEffect, useRef } from "react";

// Un effet StrictMode est démonté puis remonté aussitôt : on diffère donc la libération
// d'une tâche, et on l'annule si le même asset est réutilisé au remontage.
const pending = new WeakMap<object, number>();

export function useDeferredDispose<T extends object>(asset: T | null, dispose: (asset: T) => void) {
  const disposer = useRef(dispose);

  useEffect(() => {
    disposer.current = dispose;
  }, [dispose]);

  useEffect(() => {
    if (!asset) return;
    const scheduled = pending.get(asset);
    if (scheduled !== undefined) {
      window.clearTimeout(scheduled);
      pending.delete(asset);
    }
    return () => {
      const timer = window.setTimeout(() => {
        pending.delete(asset);
        disposer.current(asset);
      }, 0);
      pending.set(asset, timer);
    };
  }, [asset]);
}
