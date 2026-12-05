import { AudioLines, Keyboard, SlidersHorizontal } from "lucide-react"
import { FlowerAccent } from "@/components/ui/flower-accent"

const supports = [
  { icon: AudioLines, title: "Lorem ipsum", body: "Lorem ipsum dolor sit amet, consectetur adipiscing elit." },
  { icon: Keyboard, title: "Dolor sit amet", body: "Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua." },
  {
    icon: SlidersHorizontal,
    title: "Consectetur adipiscing",
    body: "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.",
  },
]

export function InclusionSection() {
  return (
    <section id="inclusion" className="relative overflow-hidden py-32">
      <FlowerAccent className="hidden -right-4 top-24 h-56 w-56 opacity-90 lg:block" />
      <div className="mx-auto mb-20 max-w-7xl px-6 text-center">
        <h2 className="mb-6 text-4xl font-normal text-balance md:text-5xl">
          Lorem ipsum dolor sit amet
        </h2>
        <p className="mx-auto max-w-2xl leading-relaxed text-muted-foreground">
          Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.
        </p>
      </div>

      <div className="relative z-10 mx-auto grid max-w-7xl gap-6 px-6 md:grid-cols-3">
        {supports.map(({ icon: Icon, title, body }) => (
          <article
            key={title}
            className="group min-h-72 rounded-3xl border border-border bg-card p-8 transition-transform duration-300 hover:-translate-y-1"
          >
            <div className="mb-12 grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand">
              <Icon className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h3 className="mb-3 text-xl font-medium">{title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
