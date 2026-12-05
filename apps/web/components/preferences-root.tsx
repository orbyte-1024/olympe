"use client";

import { useEffect, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { initPreferences, usePreferences } from "@/lib/preferences";

/** Loads stored reading comfort preferences and makes Framer Motion follow the reduced-motion choice. */
export function PreferencesRoot({ children }: { children: ReactNode }) {
  const { reduceMotion } = usePreferences();

  useEffect(() => {
    initPreferences();
  }, []);

  return <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>{children}</MotionConfig>;
}
