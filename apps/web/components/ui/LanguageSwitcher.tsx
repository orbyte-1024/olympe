"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import styles from "@/app/landing-sections.module.css";
import { LOCALES, LOCALE_COOKIE, isLocale, type Locale } from "@/lib/locale";

/** Saves the chosen language in a cookie and re-renders the page in it. */
export function setLocaleCookie(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function LanguageSwitcher() {
  const t = useTranslations("hero");
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <label className={styles.languageField}>
      <span className={styles.visuallyHidden}>{t("language")}</span>
      <select
        className={styles.languageSelect}
        value={locale}
        disabled={pending}
        onChange={(event) => {
          const next = event.currentTarget.value;
          if (!isLocale(next)) return;
          setLocaleCookie(next);
          startTransition(() => router.refresh());
        }}
      >
        {LOCALES.map((value) => (
          <option key={value} value={value} lang={value}>
            {t(`languages.${value}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
