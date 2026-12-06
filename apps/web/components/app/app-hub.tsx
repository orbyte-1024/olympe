"use client";

import { ArrowLeft, ArrowRight, Hand, SlidersHorizontal, UserRound } from "lucide-react";
import Link from "next/link"
import { SoftBackdrop } from "@/components/ui/soft-backdrop";
import { useTranslations } from "next-intl";
import { AccessibilitySettings, openComfortPanel } from "@/components/ui/AccessibilitySettings";
import { authClient } from "@/lib/auth-client";
import { LiveCaptions } from "./live-captions";
import { SpeakForMe } from "./speak-for-me";

export const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
export const surface = "rounded-[28px] border border-border/70 bg-card p-6 sm:p-8";

/** The guest home behind "Open Olympe": every tool visible at once, nothing behind a menu. */
export function AppHub() {
  const t = useTranslations("appHub");
  const signedIn = Boolean(authClient.useSession().data);

  return (
    <main className="relative isolate min-h-svh text-foreground">
      <SoftBackdrop name="operable" />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-5 sm:px-6">
        <Link href="/" className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-base font-medium ${focusRing}`}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t("back")}
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href={signedIn ? "/account" : "/login"}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-base font-medium ${focusRing}`}
          >
            <UserRound aria-hidden="true" className="size-4" />
            {signedIn ? t("account") : t("signIn")}
          </Link>
          <AccessibilitySettings />
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
        <h1 className="font-serif text-5xl font-extrabold leading-[0.95] tracking-[-0.04em] tracking-tight sm:text-5xl">{t("title")}</h1>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <LiveCaptions />
          <SpeakForMe />
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <Link href="/atlas" className={`group flex items-center gap-5 rounded-[28px] bg-lavender p-6 text-ink sm:p-8 ${focusRing}`}>
            <Hand aria-hidden="true" className="size-10 shrink-0" strokeWidth={1.75} />
            <span className="flex-1">
              <span className="block text-2xl font-semibold">{t("learn.title")}</span>
              <span className="mt-1 block text-lg">{t("learn.lead")}</span>
            </span>
            <ArrowRight aria-hidden="true" className="size-6 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
          </Link>
          <button
            type="button"
            onClick={openComfortPanel}
            className={`group flex items-center gap-5 rounded-[28px] bg-peach p-6 text-left text-ink sm:p-8 ${focusRing}`}
          >
            <SlidersHorizontal aria-hidden="true" className="size-10 shrink-0" strokeWidth={1.75} />
            <span className="flex-1">
              <span className="block text-2xl font-semibold">{t("comfort.title")}</span>
              <span className="mt-1 block text-lg">{t("comfort.lead")}</span>
            </span>
            <ArrowRight aria-hidden="true" className="size-6 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </main>
  );
}
