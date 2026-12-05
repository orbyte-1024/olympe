import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import atlasEn from "@/content/atlas.en";
import atlasFr from "@/content/atlas.fr";
import atlasMg from "@/content/atlas.mg";
import en from "@/content/hero.en";
import fr from "@/content/hero.fr";
import mg from "@/content/hero.mg";
import siteEn from "@/content/site.en";
import siteFr from "@/content/site.fr";
import siteMg from "@/content/site.mg";
import { LOCALE_COOKIE, isLocale, negotiateLocale } from "@/lib/locale";

const translations = {
  fr: { ...fr, ...siteFr, atlas: atlasFr },
  mg: { ...mg, ...siteMg, atlas: atlasMg },
  en: { ...en, ...siteEn, atlas: atlasEn },
};

// Locale order: explicit route segment (sketch variant), saved choice, browser language, French.
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(requested)
    ? requested
    : isLocale(saved)
      ? saved
      : negotiateLocale((await headers()).get("accept-language"));

  return { locale, messages: translations[locale] };
});
