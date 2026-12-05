import Link from "next/link"
import { AtSign, Globe, Link2, Share2 } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import type { SiteMessages } from "@/content/site.fr"
import { LINKS } from "@/lib/links"

type LinkKey = keyof SiteMessages["footer"]["links"]
type FooterLink = { key: LinkKey; href?: string }
type ColumnKey = "discover" | "app" | "event" | "help"

// Entries without href are plain facts, not dead links. Organisers are proper names.
const columns: { key: ColumnKey; links: (FooterLink | { name: string })[] }[] = [
  {
    key: "discover",
    links: [
      { key: "howItWorks", href: "#how-it-works" },
      { key: "features", href: "#features" },
      { key: "accessibility", href: "#inclusion" },
      { key: "audience", href: "#testimonials" },
    ],
  },
  {
    key: "app",
    links: [
      { key: "webapp", href: LINKS.webapp },
      { key: "install", href: "/download" },
      { key: "comfort", href: "#features" },
      { key: "login", href: "/login" },
    ],
  },
  {
    key: "event",
    links: [{ name: "Red Shalk Inclusion" }, { name: "JCI Antananarivo" }, { name: "In Charge Madagascar" }, { key: "city" }],
  },
  {
    key: "help",
    links: [{ key: "faq", href: "#faq" }, { key: "languages" }, { key: "localSettings" }, { key: "noAccount" }],
  },
]

export function Footer() {
  const t = useTranslations("footer")
  return (
    <div className="relative">
      <div className="absolute -top-[20vw] left-0 right-0 w-full h-[50vw] z-0 overflow-hidden">
        <Image src="/images/footer-bg.png" alt="" fill className="object-cover" priority />
      </div>

      <div className="absolute -top-[15vw] left-0 right-0 flex items-end justify-center overflow-visible pointer-events-none z-10">
        <h2 className="font-bold text-center text-[14vw] leading-[0.85] tracking-tighter text-white whitespace-nowrap">
          OLYMPE
        </h2>
      </div>

      <footer id="contact" className="relative z-20 border-t border-border py-16 px-6 bg-background">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2 md:col-span-1">
              <Link href="/" className="flex items-center gap-2 mb-4">
                <svg
                  className="w-5 h-5 text-foreground"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <span className="text-base font-medium text-foreground">Olympe</span>
              </Link>
              <p className="text-sm text-muted-foreground mb-6">{t("tagline")}</p>
              <div className="flex gap-4">
                <Link
                  href="#how-it-works"
                  aria-label={t("icons.discover")}
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                </Link>
                <Link
                  href="/download"
                  aria-label={t("icons.install")}
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <Link2 className="w-4 h-4" />
                </Link>
                <Link
                  href="#faq"
                  aria-label={t("icons.faq")}
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <AtSign className="w-4 h-4" />
                </Link>
                <Link
                  href={LINKS.webapp}
                  aria-label={t("icons.webapp")}
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <Globe className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {columns.map((column) => (
              <div key={column.key}>
                <h4 className="text-sm font-medium text-foreground mb-4 uppercase tracking-wider">{t(`columns.${column.key}`)}</h4>
                <ul className="space-y-3">
                  {column.links.map((link) => {
                    const label = "name" in link ? link.name : t(`links.${link.key}`)
                    return (
                      <li key={label}>
                        {"href" in link && link.href ? (
                          <Link
                            href={link.href}
                            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {label}
                          </Link>
                        ) : (
                          <span className="text-sm text-muted-foreground">{label}</span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div className="pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-muted-foreground">{t("copyright")}</p>
            <p className="text-xs text-muted-foreground">{t("madeAt")}</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
