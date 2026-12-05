"use client";

import { AnimatePresence, motion } from "framer-motion";
import { landing } from "@/content/landing.fr";

/** Écran de chargement sobre : un nom, un filet qui balaie, aucun logo qui tourne. */
export function Preloader({ ready, label }: { ready: boolean; label: string }) {
  return (
    <AnimatePresence>
      {!ready && (
        <motion.div
          className="fixed inset-0 z-[80] flex flex-col justify-between bg-paper px-[var(--gutter)] py-8"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          role="status"
          aria-live="polite"
        >
          <p className="text-[0.9375rem] font-medium tracking-[-0.02em]">{landing.app.name}</p>

          <div className="w-full max-w-[26rem]">
            <p className="font-ui text-[0.625rem] uppercase tracking-[0.2em] text-muted">{label}</p>
            <div className="mt-3 h-px w-full overflow-hidden bg-line">
              <motion.span
                className="block h-full w-1/3 bg-ink"
                animate={{ x: ["-120%", "320%"] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
