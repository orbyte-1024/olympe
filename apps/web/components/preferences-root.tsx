"use client";

import { useLayoutEffect, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { createApiClient } from "@olympe/contracts";
import { initPreferences, usePreferences } from "@/lib/preferences";
import { syncPreferences } from "@/lib/preferences-sync";

/** Loads stored reading comfort preferences, syncs them with the account when signed in, and makes Framer Motion follow the reduced-motion choice. */
export function PreferencesRoot({ children }: { children: ReactNode }) {
  const { reduceMotion } = usePreferences();

  useLayoutEffect(() => {
    initPreferences();
    return syncPreferences(createApiClient({ baseUrl: "", retries: 0 }));
  }, []);

  return <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>{children}</MotionConfig>;
}
