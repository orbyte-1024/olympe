"use client";

import { useCallback, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { landing } from "@/content/landing.fr";
import { setPreferences, usePreferences, type TextSize } from "@/lib/preferences";

type Props = { open: boolean; onClose: () => void };

export function ComfortPanel({ open, onClose }: Props) {
  const preferences = usePreferences();
  const firstControl = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    onClose();
    document.getElementById("comfort-trigger")?.focus();
  }, [onClose]);

  useEffect(() => {
    if (open) firstControl.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="confort"
          role="group"
          aria-labelledby="confort-titre"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: [0.22, 0.61, 0.36, 1] }}
          className="panel fixed right-[var(--gutter)] top-[calc(var(--header-h)+0.5rem)] z-[60] w-[min(20rem,calc(100vw-2*var(--gutter)))] p-4 shadow-[0_24px_48px_-36px_rgba(0,0,0,0.5)]"
        >
          <div className="flex items-start justify-between gap-4">
            <h2 id="confort-titre" className="text-[0.9375rem] font-medium tracking-[-0.01em]">
              {landing.comfort.title}
            </h2>
            <button type="button" onClick={close} className="btn btn-sm border-transparent bg-transparent px-2" aria-label={landing.comfort.close}>
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <p className="mt-2 font-ui text-xs leading-relaxed text-muted">{landing.comfort.intro}</p>

          <fieldset className="mt-4">
            <legend className="font-ui text-[0.6875rem] uppercase tracking-[0.14em] text-muted">{landing.comfort.textSize}</legend>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-[4px] border border-line p-1">
              {landing.comfort.sizes.map((size) => {
                const active = preferences.textSize === size.value;
                return (
                  <button
                    key={size.value}
                    ref={size.value === "m" ? firstControl : undefined}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPreferences({ textSize: size.value as TextSize })}
                    className={`relative h-8 rounded-[3px] font-ui text-xs ${active ? "text-paper" : "text-muted hover:text-ink"}`}
                  >
                    {active && (
                      <motion.span
                        layoutId="comfort-size"
                        className="absolute inset-0 rounded-[3px] bg-ink"
                        transition={{ type: "spring", stiffness: 420, damping: 36 }}
                      />
                    )}
                    <span className="relative">{size.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-4 space-y-1">
            <Switch
              label={landing.comfort.contrast}
              checked={preferences.contrast}
              onChange={(checked) => setPreferences({ contrast: checked })}
            />
            <Switch
              label={landing.comfort.reduceMotion}
              checked={preferences.reduceMotion}
              onChange={(checked) => setPreferences({ reduceMotion: checked })}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-[4px] py-2 text-left"
    >
      <span className="font-ui text-xs text-ink">{label}</span>
      <span
        aria-hidden="true"
        className={`relative h-[1.125rem] w-8 shrink-0 rounded-full border transition-colors ${
          checked ? "border-ink bg-ink" : "border-line-strong bg-surface-2"
        }`}
      >
        <motion.span
          className={`absolute top-[2px] h-[0.75rem] w-[0.75rem] rounded-full ${checked ? "bg-paper" : "bg-line-strong"}`}
          animate={{ left: checked ? "calc(100% - 0.875rem)" : "2px" }}
          transition={{ type: "spring", stiffness: 500, damping: 34 }}
        />
      </span>
    </button>
  );
}
