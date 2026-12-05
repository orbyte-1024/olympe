import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import QRCode from "qrcode";
import styles from "@/components/ui/inclusion-hero.module.css";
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

export default async function DownloadPage() {
  const t = await getTranslations("installPage");
  const available = apkUrl() !== null;
  const target = `${await siteOrigin()}/apk`;
  const qr = available
    ? await QRCode.toString(target, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#161616", light: "#ffffff" } })
    : null;

  return (
    <main className={styles.hero}>
      <div className={styles.content}>
        <div className={styles.copy}>
          <h1 className={styles.headline}>{t("title")}</h1>
          {qr ? (
            <>
              <p className={styles.blurb}>{t("intro")}</p>
              {/* SVG generated here from our own URL. */}
              <div
                role="img"
                aria-label={t("qrLabel")}
                className="my-6 w-56 max-w-full rounded-xl bg-white p-2 [&>svg]:h-auto [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: qr }}
              />
              <div className={styles.actions}>
                <a className={styles.primaryAction} href="/apk">
                  {t("button")}
                </a>
              </div>
              <h2 className="mt-8 text-lg font-semibold">{t("stepsTitle")}</h2>
              <ol className={`${styles.blurb} mt-2 list-decimal space-y-1 pl-5`}>
                {(t.raw("steps") as string[]).map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </>
          ) : (
            <p className={styles.blurb}>{t("unavailable")}</p>
          )}
          <div className={`${styles.actions} mt-6`}>
            <Link href="/" className="underline underline-offset-4">
              {t("back")}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
