import Link from "next/link"
import { AtSign, Globe, Link2, Share2 } from "lucide-react"
import Image from "next/image"

const footerLinks = {
  product: [
    { label: "Lorem", href: "#" },
    { label: "Ipsum", href: "#" },
    { label: "Dolor", href: "#" },
    { label: "Sit", href: "#" },
  ],
  company: [
    { label: "Lorem", href: "#" },
    { label: "Ipsum", href: "#" },
    { label: "Dolor", href: "#" },
    { label: "Sit", href: "#" },
  ],
  legal: [
    { label: "Lorem", href: "#" },
    { label: "Ipsum", href: "#" },
    { label: "Dolor", href: "#" },
    { label: "Sit", href: "#" },
  ],
  support: [
    { label: "Lorem", href: "#" },
    { label: "Ipsum", href: "#" },
    { label: "Dolor", href: "#" },
    { label: "Sit", href: "#" },
  ],
}

export function Footer() {
  return (
    <div className="relative">
      <div className="absolute -top-[20vw] left-0 right-0 w-full h-[50vw] z-0 overflow-hidden">
        <Image src="/images/footer-bg.png" alt="" fill className="object-cover" priority />
      </div>

      <div className="absolute -top-[15vw] left-0 right-0 flex items-end justify-center overflow-visible pointer-events-none z-10">
        <h2 className="font-bold text-center text-[14vw] leading-[0.85] tracking-tighter text-white whitespace-nowrap">
          LOREM IPSUM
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
                <span className="text-base font-medium text-foreground">Lorem Ipsum</span>
              </Link>
              <p className="text-sm text-muted-foreground mb-6">Lorem ipsum dolor sit amet.</p>
              <div className="flex gap-4" aria-label="Lorem ipsum">
                <Link
                  href="#"
                  aria-label="Lorem ipsum"
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                </Link>
                <Link
                  href="#"
                  aria-label="Lorem ipsum"
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <Link2 className="w-4 h-4" />
                </Link>
                <Link
                  href="#"
                  aria-label="Lorem ipsum"
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <AtSign className="w-4 h-4" />
                </Link>
                <Link
                  href="#"
                  aria-label="Lorem ipsum"
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand transition-colors"
                >
                  <Globe className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-foreground mb-4 uppercase tracking-wider">Lorem</h4>
              <ul className="space-y-3">
                {footerLinks.product.map((link, i) => (
                  <li key={i}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-medium text-foreground mb-4 uppercase tracking-wider">Ipsum</h4>
              <ul className="space-y-3">
                {footerLinks.company.map((link, i) => (
                  <li key={i}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-medium text-foreground mb-4 uppercase tracking-wider">Dolor</h4>
              <ul className="space-y-3">
                {footerLinks.legal.map((link, i) => (
                  <li key={i}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-medium text-foreground mb-4 uppercase tracking-wider">Sit</h4>
              <ul className="space-y-3">
                {footerLinks.support.map((link, i) => (
                  <li key={i}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-muted-foreground">© Lorem Ipsum</p>
            <p className="text-xs text-muted-foreground">Lorem ipsum dolor sit amet</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
