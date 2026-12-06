import { ArrowRight, Download } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useTranslations } from "next-intl"

const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"

/** The last call to action, set on the landscape that ends the page, just above the footer. */
export function CTASection() {
  const t = useTranslations("cta")
  return (
    <section aria-labelledby="cta-title" className="relative isolate flex min-h-[70svh] items-center justify-center overflow-hidden px-6 py-24">
      <Image src="/images/inclusion-coast.webp" alt="" fill sizes="100vw" className="-z-20 object-cover object-[center_70%]" />
      {/* Darker than the auth overlay: white text must stay readable over the pale sky. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(17,24,31,0.55)_0%,rgba(17,24,31,0.35)_55%,rgba(17,24,31,0.55)_100%)]" />

      <div className="mx-auto max-w-3xl text-center text-white">
        <h2 id="cta-title" className="font-serif text-5xl font-normal leading-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)] md:text-6xl">
          {t("title")}
        </h2>
        <p className="mt-5 text-xl leading-relaxed text-white drop-shadow-[0_1px_8px_rgba(0,0,0,0.5)]">{t("body")}</p>

        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href="/login"
            className={`inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-brand px-7 text-lg font-semibold text-brand-foreground transition-transform motion-safe:hover:-translate-y-0.5 ${focusRing}`}
          >
            {t("primary")}
            <ArrowRight aria-hidden="true" className="size-5" />
          </Link>
          <Link
            href="/download"
            className={`inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl border border-white/70 bg-black/25 px-7 text-lg font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/40 ${focusRing}`}
          >
            <Download aria-hidden="true" className="size-5" />
            {t("secondary")}
          </Link>
        </div>
      </div>
    </section>
  )
}
