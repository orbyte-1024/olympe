import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import styles from "@/components/ui/inclusion-hero.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("installPage");
  return { title: t("metaTitle") };
}

export default async function InstallPage() {
  const t = await getTranslations("hero.install");

  return (
    <main className={styles.hero}>
      <div className={styles.content}>
        <div className={styles.copy}>
          <h1 className={styles.headline}>{t("title")}</h1>
          <p className={styles.blurb}>{t("unavailable")}</p>
          <div className={styles.actions}>
            <Link className={styles.primaryAction} href="/">
              {t("return")}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
