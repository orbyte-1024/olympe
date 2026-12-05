"use client";

import { landing } from "@/content/landing.fr";
import type { Step } from "@/lib/journey";
import { CtaWall } from "./CtaWall";
import { WelcomeAudioPlayer } from "@/components/voice/WelcomeAudioPlayer";

type Props = {
  step: Step;
  total: number;
  nextId: string | null;
  ctaAnchored: boolean;
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** Une section = une salle du couloir. Le texte reste du vrai texte, dans le flux du document. */
export function StepSection({ step, total, nextId, ctaAnchored }: Props) {
  const { section, index } = step;
  const titleId = `${section.id}-titre`;
  const isLast = index === total - 1;

  if (index === 0) {
    return (
      <section id={section.id} aria-labelledby={titleId} className="relative">
        <div className="hero-veil pointer-events-none absolute inset-0 md:right-auto md:w-[62%]" aria-hidden="true" />

        <div className="relative flex min-h-svh flex-col justify-end px-[var(--gutter)] pb-[calc(var(--dock-h)+1.75rem)] pt-[calc(var(--header-h)+2rem)] md:justify-center md:pb-24">
          <div data-reveal className="w-full max-w-[34rem]">
            <p className="eyebrow">{landing.hero.meta}</p>

            <h1 id={titleId} className="display mt-5">
              <span className="block overflow-hidden pb-[0.08em]">
                <span data-reveal-line className="block">
                  {section.title}
                </span>
              </span>
            </h1>

            <p data-reveal-block className="body-text mt-5 max-w-[33ch]">
              {section.body}
            </p>

            <div data-reveal-block className="mt-7 flex flex-wrap items-center gap-2">
              {nextId && (
                <a href={`#${nextId}`} className="btn btn-primary">
                  {landing.hero.start}
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
                    <path d="M3.5 8h9M8.75 4.25L12.5 8l-3.75 3.75" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              )}
            </div>

            <div data-reveal-block className="mt-3">
              <WelcomeAudioPlayer locale="fr" />
            </div>

            <p data-reveal-block className="mt-8 flex items-center gap-2.5 font-ui text-[0.625rem] uppercase tracking-[0.18em] text-muted">
              <span className="h-px w-7 bg-line-strong" aria-hidden="true" />
              {landing.hero.hint}
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (isLast) {
    return (
      <section id={section.id} aria-labelledby={titleId} className="relative">
        <div className="flex min-h-svh items-end px-[var(--gutter)] pb-[calc(var(--dock-h)+1.5rem)] pt-[calc(var(--header-h)+2rem)] md:items-center">
          <div className="w-full">
            <CtaWall section={section} titleId={titleId} anchored={ctaAnchored} />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id={section.id} aria-labelledby={titleId} className="relative">
      <div className="mx-auto flex min-h-svh max-w-[110rem] items-end px-[var(--gutter)] pb-[calc(var(--dock-h)+1.5rem)] pt-[calc(var(--header-h)+3rem)] md:items-center md:py-24">
        <article
          data-reveal
          className={`panel pointer-events-auto w-full max-w-[26.5rem] p-6 md:p-8 ${index % 2 === 1 ? "" : "md:ml-auto"}`}
        >
          <div className="flex items-center gap-2.5">
            <span className="index-mark">{pad(index + 1)}</span>
            <span className="h-px w-5 bg-line-strong" aria-hidden="true" />
            <span className="eyebrow">{section.nav}</span>
          </div>

          <h2 id={titleId} className="display-sm mt-4">
            <span className="block overflow-hidden pb-[0.08em]">
              <span data-reveal-line className="block">
                {section.title}
              </span>
            </span>
          </h2>

          <p data-reveal-block className="body-text mt-4">
            {section.body}
          </p>

          <p data-reveal-block className="mt-6 font-ui text-[0.75rem] leading-relaxed text-muted">
            {section.note}
          </p>
        </article>
      </div>
    </section>
  );
}
