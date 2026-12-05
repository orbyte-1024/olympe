"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { setScroll } from "@/lib/scroll-store";

gsap.registerPlugin(ScrollTrigger);

/** Une seule ScrollTrigger pour la progression : elle alimente le store, rien d'autre. */
export function ScrollDriver({ total }: { total: number }) {
  useEffect(() => {
    const element = document.getElementById("parcours");
    if (!element) return;

    const trigger = ScrollTrigger.create({
      trigger: element,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => setScroll(self.progress, Math.round(self.progress * (total - 1))),
    });
    setScroll(trigger.progress, Math.round(trigger.progress * (total - 1)));

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh).catch(() => undefined);

    return () => {
      window.removeEventListener("load", refresh);
      trigger.kill();
    };
  }, [total]);

  return null;
}
