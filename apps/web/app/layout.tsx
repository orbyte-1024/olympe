import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { Atkinson_Hyperlegible, Geist_Mono, Inter, Playfair_Display } from "next/font/google";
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

export const metadata: Metadata = {
  title: "Olympe — le numérique, lisible par chacun",
  description:
    "Une application qui lit la page à voix haute, adapte l’affichage à chacun et fonctionne même avec une connexion fragile. En français, malgache et anglais.",
};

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
        <NextIntlClientProvider>
          <PreferencesRoot>{children}</PreferencesRoot>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
