import Link from "next/link"
import { AtSign, Globe, Link2, Share2 } from "lucide-react"
import Image from "next/image"
import { LINKS } from "@/lib/links"

type FooterLink = { label: string; href?: string }

// Entries without href are plain facts, not dead links.
const footerLinks: Record<"discover" | "app" | "event" | "help", FooterLink[]> = {
  discover: [
    { label: "Comment ça marche", href: "#how-it-works" },
    { label: "Fonctionnalités", href: "#features" },
    { label: "Accessibilité", href: "#inclusion" },
    { label: "Pour qui", href: "#testimonials" },
  ],
  app: [
    { label: "Ouvrir la web app", href: LINKS.webapp },
    { label: "Installer sur Android", href: "/install" },
    { label: "Confort de lecture", href: "#features" },
    { label: "Voir l’application", href: "#demo" },
  ],
  event: [
    { label: "Red Shalk Inclusion" },
    { label: "JCI Antananarivo" },
    { label: "In Charge Madagascar" },
    { label: "Antananarivo, Madagascar" },
  ],
  help: [
    { label: "Questions fréquentes", href: "#faq" },
    { label: "Français, malgache, anglais" },
    { label: "Réglages gardés sur l’appareil" },
    { label: "Aucun compte obligatoire" },
  ],
}

const columns = [
  { title: "Découvrir", links: footerLinks.discover },
  { title: "Application", links: footerLinks.app },
  { title: "Hackathon", links: footerLinks.event },
  { title: "Aide", links: footerLinks.help },
]

export function Footer() {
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
              <p className="text-sm text-muted-foreground mb-6">Le numérique, lisible par chacun.</p>
              <div className="flex gap-4">
                <Link
                  href="#how-it-works"
                  aria-label="Découvrir l’application"
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                </Link>
                <Link
                  href="/install"
                  aria-label="Lien d’installation Android"
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <Link2 className="w-4 h-4" />
                </Link>
                <Link
                  href="#faq"
                  aria-label="Questions fréquentes"
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <AtSign className="w-4 h-4" />
                </Link>
                <Link
                  href={LINKS.webapp}
                  aria-label="Ouvrir la web app"
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <Globe className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {columns.map((column) => (
              <div key={column.title}>
                <h4 className="text-sm font-medium text-foreground mb-4 uppercase tracking-wider">{column.title}</h4>
                <ul className="space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {link.href ? (
                        <Link
                          href={link.href}
                          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {link.label}
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">{link.label}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-muted-foreground">© 2026 Olympe</p>
            <p className="text-xs text-muted-foreground">Conçu au hackathon « Inclusion à travers le digital »</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
