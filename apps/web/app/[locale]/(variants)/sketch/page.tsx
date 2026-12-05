import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import InclusionHero from "@/components/ui/inclusion-hero";
import en from "@/content/hero.en";
import fr from "@/content/hero.fr";
import mg from "@/content/hero.mg";

const translations = { fr, mg, en } as const;
type Locale = keyof typeof translations;

const locales = Object.keys(translations) as Locale[];

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const title = translations[locale].hero.brand;
  return {
    title: `${title} — hackathon à Antananarivo`,
    description: translations[locale].hero.blurb,
  };
}

export default async function SketchHeroPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  setRequestLocale(locale);
  return (
    <NextIntlClientProvider locale={locale} messages={translations[locale]}>
      <InclusionHero />
    </NextIntlClientProvider>
  );
}

function isLocale(value: string): value is Locale {
  return Object.hasOwn(translations, value);
}
