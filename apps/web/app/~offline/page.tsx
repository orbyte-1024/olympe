import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import styles from "@/components/ui/inclusion-hero.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("offlinePage");
  return { title: t("metaTitle") };
}

// Served by the service worker when a page is requested without network and was never visited.
export default async function OfflinePage() {
  const t = await getTranslations("offlinePage");

  return (
    <main className={styles.hero}>
      <div className={styles.content}>
        <div className={styles.copy}>
          <h1 className={styles.headline}>{t("title")}</h1>
          <p className={styles.blurb}>{t("body")}</p>
          <div className={styles.actions}>
            {/* Full navigation on purpose: the precached home HTML opens offline, a client RSC fetch would not. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a className={styles.primaryAction} href="/">
              {t("home")}
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
