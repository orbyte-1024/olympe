import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Atkinson_Hyperlegible, Geist_Mono, Inter, Playfair_Display } from "next/font/google";
import { AtlasProgressHydrator } from "@/components/atlas/atlas-progress-hydrator";
import { SerwistProvider } from "@serwist/next/react";
import { PreferencesRoot } from "@/components/preferences-root";
import { PREFERENCES_SCRIPT } from "@/lib/preferences-script";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], display: "swap" });
// Only downloaded when the dyslexia-friendly option is on.
const legible = Atkinson_Hyperlegible({
  variable: "--font-legible",
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("title"), description: t("description") };
}

export const viewport: Viewport = {
  themeColor: "#fafafa",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${geistMono.variable} ${playfair.variable} ${legible.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        {/* No service worker in development: it would serve stale pages while editing. */}
        <SerwistProvider
          swUrl="/sw.js"
          disable={process.env.NODE_ENV === "development"}
          reloadOnOnline={false}
        >
          <NextIntlClientProvider>
            <PreferencesRoot>
              <AtlasProgressHydrator />
              {children}
            </PreferencesRoot>
          </NextIntlClientProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
