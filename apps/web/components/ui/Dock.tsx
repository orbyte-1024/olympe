"use client";

import { landing } from "@/content/landing.fr";
import type { Step } from "@/lib/journey";

type Props = {
  steps: readonly Step[];
  active: number;
  onMove: (direction: -1 | 1) => void;
  onGoTo: (index: number) => void;
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function Dock({ steps, active, onMove, onGoTo }: Props) {
  const current = steps[active];
  const total = steps.length;

  return (
    <nav
      aria-label={landing.labels.nav}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/90 backdrop-blur-xl"
    >
      <div
        className="absolute inset-x-0 top-0 flex h-[3px] gap-[2px]"
        role="progressbar"
        aria-label={landing.labels.progress}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={active + 1}
      >
        {steps.map((step, index) => (
          <span
            key={step.section.id}
            aria-hidden="true"
            className={`h-full flex-1 ${index <= active ? "bg-accent" : "bg-line"}`}
          />
        ))}
      </div>

      <div className="mx-auto flex max-w-[110rem] flex-col gap-1 px-[var(--gutter)] py-2 md:flex-row md:items-center md:gap-3 md:py-2.5">
        <ol className="no-scrollbar -mx-1 hidden flex-1 items-center gap-1 overflow-x-auto px-1 md:flex">
          {steps.map((step, index) => (
            <li key={step.section.id}>
              <a
                href={`#${step.section.id}`}
                className="pill"
                aria-current={index === active ? "step" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  onGoTo(index);
                }}
              >
                <span className="pill-index" aria-hidden="true">
                  {pad(index + 1)}
                </span>
                {step.section.nav}
              </a>
            </li>
          ))}
        </ol>

        <div className="flex items-center justify-between gap-2 md:justify-end">
          <p className="index-mark min-w-0 truncate text-right font-ui text-[0.75rem] normal-case tracking-normal text-ink md:hidden" aria-hidden="true">
            {current?.section.nav}
          </p>

          <div className="flex items-center gap-1">
            <button
              type="button"
              className="btn btn-sm btn-icon"
              onClick={() => onMove(-1)}
              disabled={active === 0}
              aria-label={landing.labels.prev}
            >
              <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M9.75 3.5L5.25 8l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-icon"
              onClick={() => onMove(1)}
              disabled={active === total - 1}
              aria-label={landing.labels.next}
            >
              <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M6.25 3.5L10.75 8l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          <a
            href="#liens"
            className="btn btn-sm"
            onClick={(event) => {
              event.preventDefault();
              onGoTo(total - 1);
            }}
          >
            <span className="sm:hidden">La suite</span>
            <span className="hidden sm:inline">{landing.labels.linksJump}</span>
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
              <path d="M4 6.5L8 10.5l4-4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {current ? landing.labels.step(active + 1, total, current.section.title) : ""}
      </p>
    </nav>
  );
}
