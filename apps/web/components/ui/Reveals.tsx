"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reducedMotionRequested, usePreferences } from "@/lib/preferences";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Révélations de texte pilotées par le scroll (GSAP seul ; le chrome est à Framer Motion). */
export function Reveals({ total }: { total: number }) {
  const preferences = usePreferences();

  useGSAP(
    () => {
      if (reducedMotionRequested()) return;

      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((group) => {
        const lines = group.querySelectorAll<HTMLElement>("[data-reveal-line]");
        const blocks = group.querySelectorAll<HTMLElement>("[data-reveal-block]");
        if (lines.length === 0 && blocks.length === 0) return;

        const timeline = gsap.timeline({
          scrollTrigger: { trigger: group, start: "top 82%", once: true },
        });

        if (lines.length > 0) {
          timeline.fromTo(
            lines,
            { yPercent: 118, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 0.95, ease: "power3.out", stagger: 0.08 },
          );
        }
        if (blocks.length > 0) {
          timeline.fromTo(
            blocks,
            { y: 14, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.6, ease: "power2.out", stagger: 0.07 },
            lines.length > 0 ? 0.14 : 0,
          );
        }
      });

      ScrollTrigger.refresh();
    },
    { dependencies: [total, preferences.reduceMotion], revertOnUpdate: true },
  );

  return null;
}
