"use client";

import { SlidersHorizontal } from "lucide-react";
import { usePreferences, type ColorPalette, type TextSize } from "@/lib/preferences";

const TEXT_SIZE_LABELS: Record<TextSize, string> = {
  s: "Texte petit",
  m: "Texte standard",
  l: "Texte grand",
};

const PALETTE_LABELS: Record<ColorPalette, string> = {
  neutral: "Palette standard",
  protanopia: "Protanopie",
  deuteranopia: "Deutéranopie",
  tritanopia: "Tritanopie",
};

export function ComfortPreview() {
  const preferences = usePreferences();

  function openSettings() {
    const settings = document.querySelector<HTMLDetailsElement>('[data-settings-bar="true"]');
    if (!settings) return;
    settings.open = true;
    settings.querySelector("summary")?.focus();
  }

  return (
    <div className="w-full rounded-2xl border border-border bg-background p-6 text-foreground shadow-sm md:p-8">
      <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <span className="text-sm text-muted-foreground">Aperçu en direct</span>
        <strong className="text-sm font-medium">Vos préférences</strong>
      </div>
      <p className="mt-6 font-serif text-2xl leading-tight tracking-tight">
        Ce texte suit la taille et le contraste que vous choisissez.
      </p>
      <div className="mt-5 flex flex-wrap gap-2" aria-live="polite">
        <span className="rounded-full border border-border px-3 py-1 text-xs">{TEXT_SIZE_LABELS[preferences.textSize]}</span>
        <span className="rounded-full border border-border px-3 py-1 text-xs">
          {preferences.contrast ? "Contraste élevé" : "Contraste standard"}
        </span>
        <span className="rounded-full border border-border px-3 py-1 text-xs">{PALETTE_LABELS[preferences.palette]}</span>
        {preferences.reduceMotion && (
          <span className="rounded-full border border-border px-3 py-1 text-xs">Animations réduites</span>
        )}
      </div>
      <button
        className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
        type="button"
        onClick={openSettings}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        Modifier mes réglages
      </button>
    </div>
  );
}
