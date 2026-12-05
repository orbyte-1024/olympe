import { Bot, Hand, WifiOff } from "lucide-react"
import { FlowerAccent } from "@/components/ui/flower-accent"
import { useTranslations } from "next-intl"

const supports = [
  { icon: Bot, key: "assistant" },
  { icon: Hand, key: "atlas" },
  { icon: WifiOff, key: "offline" },
] as const

export function InclusionSection() {
  const t = useTranslations("inclusion")
  return (
    <section id="inclusion" className="relative overflow-hidden py-32">
      <FlowerAccent className="hidden -right-4 top-24 h-56 w-56 opacity-90 lg:block" />
      <div className="mx-auto mb-20 max-w-7xl px-6 text-center">
        <h2 className="mb-6 font-serif text-4xl font-normal text-balance md:text-5xl">
          {t("title")}
        </h2>
        <p className="mx-auto max-w-2xl leading-relaxed text-muted-foreground">
          {t("intro")}
        </p>
      </div>

      <div className="relative z-10 mx-auto grid max-w-7xl gap-6 px-6 md:grid-cols-3">
        {supports.map(({ icon: Icon, key }) => (
          <article
            key={key}
            className="group min-h-72 rounded-3xl border border-border bg-card p-8 transition-transform duration-300 hover:-translate-y-1"
          >
            <div className="mb-12 grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand">
              <Icon className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h3 className="mb-3 text-xl font-medium">{t(`items.${key}.title`)}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{t(`items.${key}.body`)}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
