"use client";

import { motion } from "framer-motion";
import { landing } from "@/content/landing.fr";

type Props = {
  comfortOpen: boolean;
  onToggleComfort: () => void;
};

/** Chrome discret : un nom, un réglage. Le parcours vit dans le dock. */
export function Header({ comfortOpen, onToggleComfort }: Props) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 0.61, 0.36, 1] }}
      className="fixed inset-x-0 top-0 z-50 h-[var(--header-h)] border-b border-line bg-paper/85 backdrop-blur-md"
    >
      <div className="mx-auto flex h-full max-w-[110rem] items-center justify-between gap-4 px-[var(--gutter)]">
        <a href={`#${landing.hero.id}`} className="min-w-0">
          <span className="block truncate text-[0.9375rem] font-medium tracking-[-0.02em]">{landing.app.name}</span>
        </a>

        <button
          id="comfort-trigger"
          type="button"
          onClick={onToggleComfort}
          aria-expanded={comfortOpen}
          aria-controls="confort"
          aria-label={landing.labels.comfort}
          className="btn btn-sm btn-quiet"
        >
          <span className="font-ui text-[0.8125rem] sm:hidden" aria-hidden="true">
            Aa
          </span>
          <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true" className="hidden sm:block">
            <path d="M2.5 4.5h11M2.5 8h7M2.5 11.5h9" strokeLinecap="round" />
          </svg>
          <span className="hidden sm:inline">{landing.labels.comfort}</span>
        </button>
      </div>
    </motion.header>
  );
}
