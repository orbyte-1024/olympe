import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Captions, Hand, MessageSquareText, WifiOff, type LucideIcon } from "lucide-react";
import QRCode from "qrcode";
import { apkUrl } from "@/lib/apk";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("installPage");
  return { title: t("metaTitle") };
}

/** The production domain when set, so a QR printed from a preview deploy still works later. */
async function siteOrigin() {
  const configured = process.env.NEXT_PUBLIC_WEBAPP_URL?.trim();
  if (configured) return new URL(configured).origin;
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3000";
  return `${list.get("x-forwarded-proto") ?? "https"}://${host}`;
}

const FEATURE_ICONS: LucideIcon[] = [Captions, MessageSquareText, Hand, WifiOff];
const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4";

export default async function DownloadPage() {
  const t = await getTranslations("installPage");
  const available = apkUrl() !== null;
  const target = `${await siteOrigin()}/apk`;
  // A QR code must stay dark on white to scan, whatever the theme or palette.
  const qr = available
    ? await QRCode.toString(target, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#161616", light: "#ffffff" } })
    : null;
  const steps = t.raw("steps") as string[];
  const features = t.raw("features") as string[];

  return (
    <main className="relative min-h-svh overflow-hidden bg-background">
      <div aria-hidden="true" className="fixed inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/images/hero-bg.png')" }} />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-[linear-gradient(180deg,rgba(17,24,31,0.3)_0%,rgba(17,24,31,0.08)_45%,rgba(17,24,31,0.2)_100%)]"
      />

      <div className="relative mx-auto flex min-h-svh w-full max-w-[1440px] flex-col justify-end px-4 pt-8 sm:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.9fr)] lg:items-center lg:gap-16 lg:px-16 lg:py-12">
        <section aria-labelledby="download-hero-title" className="flex flex-col justify-end px-2 pb-7 pt-12 text-white sm:px-6 lg:justify-center lg:pb-0">
          <Link
            href="/"
            className={`mb-9 w-fit rounded-full border border-white/40 bg-black/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm ${focusRing} focus-visible:outline-white`}
          >
            ← Olympe
          </Link>
          <h1
            id="download-hero-title"
            className="max-w-2xl font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-balance drop-shadow-[0_2px_12px_rgba(0,0,0,0.28)] sm:text-5xl lg:text-6xl"
          >
            {t("heroTitle")}
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/90 drop-shadow-[0_1px_8px_rgba(0,0,0,0.4)]">{t("heroText")}</p>
        </section>

        <section
          aria-labelledby="download-title"
          className="w-full rounded-t-[28px] border border-border/70 bg-background/95 px-6 pb-8 pt-7 text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_8px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.08)] backdrop-blur-md sm:px-9 sm:pt-9 lg:rounded-[28px]"
        >
          <h2 id="download-title" className="text-2xl font-semibold tracking-tight">
            {t("title")}
          </h2>

          {qr ? (
            <>
              <a
                href="/apk"
                className={`mt-6 flex min-h-14 w-full items-center justify-center rounded-2xl bg-brand px-5 text-base font-semibold text-brand-foreground ${focusRing} focus-visible:outline-ring`}
              >
                {t("button")}
              </a>
              <p className="mt-3 text-sm text-muted-foreground">{t("fileInfo")}</p>

              {/* Only useful from another screen: a phone cannot scan itself. */}
              <div className="mt-7 hidden items-center gap-5 rounded-2xl border border-border/70 bg-card/80 p-4 md:flex">
                <div
                  role="img"
                  aria-label={t("qrLabel")}
                  className="w-32 shrink-0 rounded-xl bg-white p-2 [&>svg]:h-auto [&>svg]:w-full"
                  // SVG generated here from our own URL.
                  dangerouslySetInnerHTML={{ __html: qr }}
                />
                <p className="text-sm leading-relaxed text-muted-foreground">{t("qrHint")}</p>
              </div>

              <h3 className="mt-8 text-base font-semibold">{t("stepsTitle")}</h3>
              <ol className="mt-3 space-y-3">
                {steps.map((step, index) => (
                  <li key={step} className="flex gap-3 text-sm leading-relaxed">
                    <span
                      aria-hidden="true"
                      className="grid size-7 shrink-0 place-items-center rounded-full border border-border bg-card text-xs font-semibold tabular-nums"
                    >
                      {index + 1}
                    </span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>

              <h3 className="mt-8 text-base font-semibold">{t("featuresTitle")}</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {features.map((feature, index) => {
                  const Icon = FEATURE_ICONS[index] ?? Captions;
                  return (
                    <li key={feature} className="flex items-start gap-2.5 rounded-xl bg-card/80 px-3 py-2.5 text-sm leading-snug">
                      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
                      <span>{feature}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">{t("unavailable")}</p>
          )}

          <Link href="/" className={`mt-8 inline-block text-sm underline underline-offset-4 ${focusRing} focus-visible:outline-ring`}>
            {t("back")}
          </Link>
        </section>
      </div>
    </main>
  );
}
