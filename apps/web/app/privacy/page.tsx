import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import styles from "@/components/ui/inclusion-hero.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("privacy");
  return { title: t("metaTitle") };
}

export default async function PrivacyPage() {
  const t = await getTranslations("privacy");
  const sections = t.raw("sections") as { title: string; items: string[] }[];

  return (
    <main className={styles.hero}>
      <div className={styles.content}>
        <div className={styles.copy}>
          <h1 className={styles.headline}>{t("title")}</h1>
          <p className={styles.blurb}>{t("intro")}</p>
          <p className="mt-2 text-sm">{t("updated")}</p>
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="mt-8 text-lg font-semibold">{section.title}</h2>
              <ul className={`${styles.blurb} mt-2 list-disc space-y-1 pl-5`}>
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          <div className={`${styles.actions} mt-8`}>
            <Link href="/" className="underline underline-offset-4">
              {t("back")}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
