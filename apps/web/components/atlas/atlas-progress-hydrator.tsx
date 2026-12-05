"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  refreshAtlasProgressSyncStatus,
  setAtlasProgressSyncActive,
  useAtlasProgress,
} from "@/lib/atlas-progress";

export function AtlasProgressHydrator() {
  const { data: session, isPending } = authClient.useSession();
  const [hydrated, setHydrated] = useState(() =>
    useAtlasProgress.persist.hasHydrated(),
  );

  useEffect(() => {
    let active = true;
    const markHydrated = () => {
      if (active) setHydrated(true);
    };
    const unsubscribe = useAtlasProgress.persist.onFinishHydration(markHydrated);
    if (useAtlasProgress.persist.hasHydrated()) markHydrated();
    else void useAtlasProgress.persist.rehydrate();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const shouldSync = hydrated && !isPending && Boolean(session);
    setAtlasProgressSyncActive(shouldSync);
    if (!shouldSync) return;
    void refreshAtlasProgressSyncStatus();
    return () => setAtlasProgressSyncActive(false);
  }, [hydrated, isPending, session]);

  return null;
}
