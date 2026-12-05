"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { VoiceDictation } from "@/components/voice/VoiceDictation"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

const faqs = ["account", "team", "languages", "offline", "data", "install"] as const

// Case- and accent-insensitive, so "deja" finds "déjà" whether typed or dictated.
const fold = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

export function FAQSection() {
  const t = useTranslations("faq")
  const [query, setQuery] = useState("")
  const needle = fold(query.trim())
  const shown = faqs.filter(
    (faq) => !needle || fold(`${t(`items.${faq}.question`)} ${t(`items.${faq}.answer`)}`).includes(needle),
  )
  return (
    <section id="faq" className="py-32 px-6 pb-80">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-normal mb-6 text-balance font-serif">{t("title")}</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {t("intro")}
          </p>
        </div>

        <div className="mb-8 grid gap-2">
          <label htmlFor="faq-search" className="text-sm font-medium text-foreground">
            {t("search")}
          </label>
          <input
            id="faq-search"
            type="search"
            value={query}
            maxLength={200}
            autoComplete="off"
            onChange={(event) => setQuery(event.currentTarget.value)}
            className="min-h-11 rounded-lg border border-border bg-background px-4 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          />
          <VoiceDictation inputId="faq-search" value={query} onChange={setQuery} maxLength={200} />
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {shown.length === 0 ? t("noResults") : ""}
          </p>
        </div>

        <Accordion type="single" collapsible className="space-y-3 py-0 my-0">
          {shown.map((faq) => (
            <AccordionItem
              key={faq}
              value={faq}
              className="bg-card border border-border rounded-xl px-6 data-[state=open]:border-brand"
            >
              <AccordionTrigger className="text-left text-base font-medium text-foreground hover:no-underline py-5">
                {t(`items.${faq}.question`)}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground pb-5 leading-relaxed text-sm">
                {t(`items.${faq}.answer`)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
