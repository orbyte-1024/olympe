"use client"

import { AudioLines, Keyboard, SlidersHorizontal } from "lucide-react"
import { motion } from "framer-motion"
import { FlowerAccent } from "@/components/ui/flower-accent"

const highlights = [
  {
    icon: AudioLines,
    title: "Lorem ipsum",
    description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  },
  {
    icon: Keyboard,
    title: "Dolor sit amet",
    description: "Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
  },
  {
    icon: SlidersHorizontal,
    title: "Consectetur",
    description: "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.",
  },
]

export function InclusionHighlights() {
  return (
    <section id="inclusion-highlights" className="relative overflow-hidden bg-background px-6 py-24">
      <FlowerAccent className="hidden -right-5 top-20 h-52 w-52 opacity-90 lg:block" />
      <div className="relative z-10 mx-auto grid max-w-6xl gap-12 md:grid-cols-3">
        {highlights.map(({ icon: Icon, title, description }, index) => (
          <motion.article
            key={title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: index * 0.08 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <Icon className="mx-auto mb-5 h-8 w-8 text-brand" strokeWidth={1.5} aria-hidden="true" />
            <h2 className="mb-3 text-xl font-medium text-foreground">{title}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
          </motion.article>
        ))}
      </div>
    </section>
  )
}
