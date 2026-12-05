"use client";

import { useEffect } from "react";
import { useAtlasProgress } from "@/lib/atlas-progress";

export function AtlasProgressHydrator() {
  useEffect(() => {
    void useAtlasProgress.persist.rehydrate();
  }, []);

  return null;
}
