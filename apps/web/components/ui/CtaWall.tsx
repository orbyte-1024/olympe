"use client";

import { landing } from "@/content/landing.fr";
import type { SectionContent } from "@/config/content";
import { LINKS } from "@/lib/links";
import { registerCtaTarget } from "@/lib/cta-anchor";

type Props = {
  section: SectionContent;
  titleId: string;
  /** Une fois la scène prête, le bloc suit le mur final ; sinon il reste dans le flux. */
  anchored: boolean;
};

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <path d="M5 11L11 5M5.5 5H11v5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Les deux CTA du mur final : de vrais liens HTML, focusables, ancrés par projection 3D. */
export function CtaWall({ section, titleId, anchored }: Props) {
  return (
    <div
      ref={anchored ? registerCtaTarget : undefined}
      className={`cta-wall ${anchored ? "cta-wall--anchored" : "cta-wall--static"}`}
    >
      <div className="cta-panel">
        <p className="eyebrow">{section.nav}</p>
        <h2 id={titleId} className="display-sm mt-3">
          {section.title}
        </h2>
        <p className="body-text mt-3">{section.body}</p>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <a
            className="btn btn-primary"
            href={LINKS.webapp}
            target="_blank"
            rel="noreferrer"
          >
            {landing.links.webapp}
            <Arrow />
          </a>
          <a className="btn" href={LINKS.apk} target="_blank" rel="noreferrer">
            {landing.links.apk}
          </a>
        </div>
      </div>
    </div>
  );
}
