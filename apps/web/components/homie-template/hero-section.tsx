"use client"

import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { ArrowUpRight, Download } from "lucide-react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { useRef } from "react"
import { SoftBackdrop, FLOWER_COLORS } from "@/components/ui/soft-backdrop"
import { useReducedMotionPreference } from "@/lib/preferences"

gsap.registerPlugin(ScrollTrigger)

const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"

const HERO_FLOWERS = [
  { className: "right-[12%] top-[14%]", color: FLOWER_COLORS[0] },
  { className: "right-[34%] top-[22%] hidden sm:block", color: FLOWER_COLORS[1] },
  { className: "left-[6%] top-[12%]", color: FLOWER_COLORS[2] },
]

/** The first screen: one large title, one sentence, two buttons. It only moves when you scroll. */
export function HeroSection() {
  const t = useTranslations("heroSection")
  const cta = useTranslations("cta")
  const reducedMotion = useReducedMotionPreference()
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (reducedMotion) return
      const scrub = { trigger: root.current, start: "top top", end: "bottom top", scrub: true }
      gsap.to("[data-hero-title]", { yPercent: -18, ease: "none", scrollTrigger: scrub })
      gsap.to("[data-flower]", { y: (index) => -120 - index * 60, rotate: (index) => (index % 2 ? 45 : -45), ease: "none", scrollTrigger: scrub })
    },
    { scope: root, dependencies: [reducedMotion], revertOnUpdate: true },
  )

  return (
    <section ref={root} className="relative isolate flex min-h-svh items-end overflow-hidden px-6 pb-16 pt-32 sm:px-10 lg:px-16 lg:pb-24">
      <SoftBackdrop name="perceivable" flowers={HERO_FLOWERS} fixed={false} />
      <div className="mx-auto w-full max-w-[1440px]">
        <h1 data-hero-title className="max-w-5xl text-[clamp(3rem,10vw,9rem)] font-extrabold leading-[0.92] tracking-[-0.04em] text-balance">
          {t("titleFirst")}{" "}
          <em className="font-accent font-medium tracking-[-0.02em]">{t("titleAccent")}</em>
        </h1>
        <p className="mt-8 max-w-xl text-xl leading-relaxed text-muted-foreground">{t("lead")}</p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/app"
            className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-foreground px-7 text-lg font-semibold text-background transition-transform motion-safe:hover:-translate-y-0.5 ${focusRing}`}
          >
            {cta("primary")}
            <ArrowUpRight aria-hidden="true" className="size-5" />
          </Link>
          <Link
            href="/download"
            className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-foreground/20 bg-background/60 px-7 text-lg font-semibold backdrop-blur-sm transition-colors hover:bg-background ${focusRing}`}
          >
            <Download aria-hidden="true" className="size-5" />
            {cta("secondary")}
          </Link>
        </div>
      </div>
    </section>
  )
}
