import Link from "next/link"
import { OlympeMark } from "@/components/ui/olympe-mark"
import { useTranslations } from "next-intl"
import type { SiteMessages } from "@/content/site.fr"
import { LINKS } from "@/lib/links"

type LinkKey = keyof SiteMessages["footer"]["links"]
type FooterLink = { key: LinkKey; href?: string }
type ColumnKey = "app" | "event" | "help"

// Entries without href are plain facts, not dead links. Organisers are proper names.
const columns: { key: ColumnKey; links: (FooterLink | { name: string })[] }[] = [
  {
    key: "app",
    links: [
      { key: "webapp", href: LINKS.webapp },
      { key: "install", href: "/download" },
      { key: "login", href: "/login" },
    ],
  },
  {
    key: "event",
    links: [{ name: "Red Shalk Inclusion" }, { name: "JCI Antananarivo" }, { name: "In Charge Madagascar" }, { key: "city" }],
  },
  {
    key: "help",
    links: [{ key: "languages" }, { key: "privacy", href: "/privacy" }, { key: "noAccount" }],
  },
]

export function Footer() {
  const t = useTranslations("footer")
  return (
    <div className="relative">

      <footer id="contact" className="relative z-20 overflow-hidden pt-16 px-6 bg-background">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-12">
            <div className="col-span-2 md:col-span-1">
              <Link href="/" className="flex items-center gap-2 mb-4">
                <OlympeMark className="h-6 w-auto text-foreground" />
                <span className="text-base font-medium text-foreground">Olympe</span>
              </Link>
              <p className="text-base text-muted-foreground">{t("tagline")}</p>
            </div>

            {columns.map((column) => (
              <div key={column.key}>
                <h4 className="text-base font-semibold text-foreground mb-4">{t(`columns.${column.key}`)}</h4>
                <ul className="space-y-3">
                  {column.links.map((link) => {
                    const label = "name" in link ? link.name : t(`links.${link.key}`)
                    return (
                      <li key={label}>
                        {"href" in link && link.href ? (
                          <Link
                            href={link.href}
                            className="text-base text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {label}
                          </Link>
                        ) : (
                          <span className="text-base text-muted-foreground">{label}</span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div className="pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-muted-foreground">{t("copyright")}</p>
            <p className="text-sm text-muted-foreground">{t("madeAt")}</p>
          </div>
        </div>
        {/* The name, set as large as the page allows and cut by the bottom edge: the last thing seen. */}
        <p
          aria-hidden="true"
          className="mt-16 -mb-[4.5vw] select-none text-center font-serif text-[23vw] font-semibold leading-[0.8] tracking-tight text-foreground"
        >
          Olympe
        </p>
      </footer>
    </div>
  )
}
