import { getRequestConfig } from "next-intl/server";
import en from "@/content/hero.en";
import fr from "@/content/hero.fr";
import mg from "@/content/hero.mg";

const translations = { fr, mg, en } as const;
type Locale = keyof typeof translations;

function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && Object.hasOwn(translations, value);
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requestedLocale = await requestLocale;
  const locale = isLocale(requestedLocale) ? requestedLocale : "fr";

  return {
    locale,
    messages: translations[locale],
  };
});
