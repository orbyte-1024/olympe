"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import { Menu, X, ArrowUpRight, ArrowRight } from "lucide-react"
import { OlympeMark } from "@/components/ui/olympe-mark"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { AccessibilitySettings } from "@/components/ui/AccessibilitySettings"
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher"
import { authClient } from "@/lib/auth-client"

export function Header() {
  const t = useTranslations("header")
  const [isOpen, setIsOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const isScrolled = true
  // Signed in: the same button opens the account instead of the sign-in page.
  const accessHref = authClient.useSession().data ? "/account" : "/login"

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setIsOpen(false)
      menuButtonRef.current?.focus()
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [isOpen])

  const handleSmoothScroll = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault()
    const element = document.getElementById(targetId)

    if (element) {
      const headerOffset = 100
      const elementPosition = element.getBoundingClientRect().top + window.scrollY
      const offsetPosition = elementPosition - headerOffset

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      })
      setIsOpen(false)
    }
  }

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    })
  }

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "px-4 pt-4" : ""}`}>
      <div
        className={`max-w-7xl mx-auto transition-all duration-300 rounded-2xl ${
          isScrolled
            ? "bg-background/80 backdrop-blur-xl border border-border px-6 py-3"
            : "bg-background/90 backdrop-blur-md px-6 py-5"
        }`}
      >
        <div className="flex items-center justify-between">
          <a href="#" onClick={handleLogoClick} aria-label={t("home")} className="flex items-center gap-2 cursor-pointer">
            <OlympeMark className="h-7 w-auto text-foreground transition-colors duration-300" />
            <span
              className="text-lg font-medium tracking-tight text-foreground transition-colors duration-300"
            >
              Olympe
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-8">
            <a
              href="#how-it-works"
              onClick={(e) => handleSmoothScroll(e, "how-it-works")}
              className={`text-sm transition-colors cursor-pointer ${
                "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("nav.howItWorks")}
            </a>
            <a
              href="#features"
              onClick={(e) => handleSmoothScroll(e, "features")}
              className={`text-sm transition-colors cursor-pointer ${
                "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("nav.features")}
            </a>
            <a
              href="#inclusion"
              onClick={(e) => handleSmoothScroll(e, "inclusion")}
              className={`text-sm transition-colors cursor-pointer ${
                "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("nav.accessibility")}
            </a>
            <a
              href="#testimonials"
              onClick={(e) => handleSmoothScroll(e, "testimonials")}
              className={`text-sm transition-colors cursor-pointer ${
                "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("nav.audience")}
            </a>
            <a
              href="#faq"
              onClick={(e) => handleSmoothScroll(e, "faq")}
              className={`text-sm transition-colors cursor-pointer ${
                "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("nav.faq")}
            </a>
            <Link href="/atlas" className="text-sm transition-colors cursor-pointer text-muted-foreground hover:text-foreground">
              {t("nav.signLanguage")}
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <AccessibilitySettings />
          <div className="hidden md:flex items-center gap-1">
            <Link
              href={accessHref}
              className={`relative flex items-center gap-0 border rounded-full pl-5 pr-1 py-1 transition-all duration-300 group overflow-hidden ${
                "border-border"
              }`}
            >
              <span
                className={`absolute inset-0 rounded-full scale-x-0 origin-right group-hover:scale-x-100 transition-transform duration-300 ${
                  "bg-brand"
                }`}
              />
              <span
                className={`text-sm pr-3 relative z-10 transition-colors duration-300 ${
                  "text-foreground group-hover:text-brand-foreground"
                }`}
              >
                {t("cta")}
              </span>
              <span className="w-8 h-8 rounded-full flex items-center justify-center relative z-10">
                <ArrowRight
                  className={`w-4 h-4 group-hover:opacity-0 absolute transition-opacity duration-300 ${
                    "text-foreground"
                  }`}
                />
                <ArrowUpRight
                  className={`w-4 h-4 opacity-0 group-hover:opacity-100 transition-all duration-300 ${
                    "text-foreground group-hover:text-brand-foreground"
                  }`}
                />
              </span>
            </Link>
          </div>

          <button
            className="md:hidden text-foreground transition-colors duration-300"
            ref={menuButtonRef}
            aria-label={isOpen ? t("closeMenu") : t("openMenu")}
            aria-expanded={isOpen}
            aria-controls="homie-mobile-menu"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          </div>
        </div>

        {isOpen && (
          <nav
            id="homie-mobile-menu"
            className={`md:hidden mt-6 pb-6 flex flex-col gap-4 border-t pt-6 ${
              "border-border"
            }`}
          >
            <a
              href="#how-it-works"
              onClick={(e) => handleSmoothScroll(e, "how-it-works")}
              className={`transition-colors cursor-pointer ${
                "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("nav.howItWorks")}
            </a>
            <a
              href="#features"
              onClick={(e) => handleSmoothScroll(e, "features")}
              className={`transition-colors cursor-pointer ${
                "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("nav.features")}
            </a>
            <a
              href="#inclusion"
              onClick={(e) => handleSmoothScroll(e, "inclusion")}
              className={`transition-colors cursor-pointer ${
                "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("nav.accessibility")}
            </a>
            <a
              href="#testimonials"
              onClick={(e) => handleSmoothScroll(e, "testimonials")}
              className={`transition-colors cursor-pointer ${
                "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("nav.audience")}
            </a>
            <a
              href="#faq"
              onClick={(e) => handleSmoothScroll(e, "faq")}
              className={`transition-colors cursor-pointer ${
                "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("nav.faq")}
            </a>
            <Link href="/atlas" className="transition-colors cursor-pointer text-muted-foreground hover:text-foreground">
              {t("nav.signLanguage")}
            </Link>
            <div
              className="mt-4 flex flex-col gap-3 border-t border-border pt-4"
            >
              <Link
                href={accessHref}
                className={`relative flex items-center gap-0 border rounded-full pl-5 pr-1 py-1 w-fit transition-all duration-300 group overflow-hidden ${
                  "border-border"
                }`}
              >
                <span
                  className={`absolute inset-0 rounded-full scale-x-0 origin-right group-hover:scale-x-100 transition-transform duration-300 ${
                    "bg-brand"
                  }`}
                />
                <span
                  className={`text-sm pr-3 relative z-10 transition-colors duration-300 ${
                    "text-foreground group-hover:text-brand-foreground"
                  }`}
                >
                  {t("cta")}
                </span>
                <span className="w-8 h-8 rounded-full flex items-center justify-center relative z-10">
                  <ArrowRight
                    className={`w-4 h-4 group-hover:opacity-0 absolute transition-opacity duration-300 ${
                      "text-foreground"
                    }`}
                  />
                  <ArrowUpRight
                    className={`w-4 h-4 opacity-0 group-hover:opacity-100 transition-all duration-300 ${
                      "text-foreground group-hover:text-brand-foreground"
                    }`}
                  />
                </span>
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  )
}
