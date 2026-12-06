"use client"

import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { ArrowUpRight, Download } from "lucide-react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { useRef } from "react"
import { FLOWER_COLORS, SoftBackdrop } from "@/components/ui/soft-backdrop"
import { useReducedMotionPreference } from "@/lib/preferences"

gsap.registerPlugin(ScrollTrigger)

const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"

const CTA_FLOWERS = [
  { className: "right-[10%] top-[16%]", color: FLOWER_COLORS[2] },
  { className: "right-[30%] top-[26%] hidden sm:block", color: FLOWER_COLORS[0] },
  { className: "left-[40%] top-[10%]", color: FLOWER_COLORS[1] },
]

/** The page ends here: a large invitation and the two ways in. */
export function CTASection() {
  const t = useTranslations("cta")
  const reducedMotion = useReducedMotionPreference()
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (reducedMotion) return
      const scrub = { trigger: root.current, start: "top bottom", end: "bottom bottom", scrub: true }
      gsap.from("[data-cta-title]", { yPercent: 30, ease: "none", scrollTrigger: scrub })
      gsap.from("[data-flower]", { y: (index) => 100 + index * 40, rotate: (index) => (index % 2 ? -50 : 50), ease: "none", scrollTrigger: scrub })
    },
    { scope: root, dependencies: [reducedMotion], revertOnUpdate: true },
  )

  return (
    <section ref={root} aria-labelledby="cta-title" className="relative isolate flex min-h-svh items-end overflow-hidden px-6 pb-20 pt-32 sm:px-10 lg:px-16">
      <SoftBackdrop name="operable" flowers={CTA_FLOWERS} fixed={false} />
      <div className="mx-auto w-full max-w-[1440px]">
        <h2 id="cta-title" data-cta-title className="text-[clamp(3rem,11vw,10rem)] font-extrabold leading-[0.9] tracking-[-0.04em]">
          {t("titleFirst")} <em className="font-accent font-medium tracking-[-0.02em]">{t("titleAccent")}</em>
        </h2>
        <p className="mt-8 max-w-xl text-xl leading-relaxed text-muted-foreground">{t("body")}</p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/app"
            className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-foreground px-7 text-lg font-semibold text-background transition-transform motion-safe:hover:-translate-y-0.5 ${focusRing}`}
          >
            {t("primary")}
            <ArrowUpRight aria-hidden="true" className="size-5" />
          </Link>
          <Link
            href="/download"
            className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-foreground/20 bg-background/60 px-7 text-lg font-semibold backdrop-blur-sm transition-colors hover:bg-background ${focusRing}`}
          >
            <Download aria-hidden="true" className="size-5" />
            {t("secondary")}
          </Link>
        </div>
      </div>
    </section>
  )
}
