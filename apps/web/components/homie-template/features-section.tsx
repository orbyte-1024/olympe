"use client"

import { Check, Contrast, Type } from "lucide-react"
import { motion } from "framer-motion"
import { useState } from "react"
import { FlowerAccent } from "@/components/ui/flower-accent"

const features = [
  "Lorem ipsum",
  "Dolor sit amet",
  "Consectetur adipiscing",
  "Sed do eiusmod",
  "Tempor incididunt",
  "Ut labore et dolore",
]

export function FeaturesSection() {
  const [largerText, setLargerText] = useState(false)
  const [highContrast, setHighContrast] = useState(false)

  return (
    <section id="features" className="py-32 px-6 relative overflow-hidden">
      <FlowerAccent className="hidden -left-8 bottom-4 h-56 w-56 opacity-90 lg:block" />
      <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 flex justify-center pointer-events-none z-0">
        <span className="font-bold text-center text-[20vw] sm:text-[18vw] md:text-[16vw] lg:text-[14vw] leading-none tracking-tighter text-muted whitespace-nowrap">
          LOREM
        </span>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1">
            <div
              className={`mx-auto max-w-md rounded-3xl border p-8 shadow-xl transition-colors ${
                highContrast ? "border-black bg-black text-white" : "border-border bg-card text-foreground"
              }`}
            >
              <div className="mb-8 flex items-center justify-between border-b border-current/15 pb-5">
                <span className="text-sm font-semibold">Lorem ipsum</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label="Toggle larger text"
                    aria-pressed={largerText}
                    onClick={() => setLargerText((current) => !current)}
                    className={`grid h-10 w-10 place-items-center rounded-full border border-current/20 transition-colors hover:bg-current/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                      largerText ? "border-brand bg-brand-soft text-brand" : ""
                    }`}
                  >
                    <Type className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Toggle high contrast"
                    aria-pressed={highContrast}
                    onClick={() => setHighContrast((current) => !current)}
                    className={`grid h-10 w-10 place-items-center rounded-full border border-current/20 transition-colors hover:bg-current/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                      highContrast ? "border-brand bg-brand-soft text-brand" : ""
                    }`}
                  >
                    <Contrast className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <p className={`mb-4 font-medium ${largerText ? "text-2xl" : "text-lg"}`}>Lorem ipsum dolor sit amet</p>
              <p className={`leading-relaxed ${largerText ? "text-lg" : "text-sm"} opacity-75`}>
                Consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
              </p>
              <div className="mt-8 h-2 overflow-hidden rounded-full bg-current/10">
                <div className="h-full w-2/3 rounded-full bg-current/50" />
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2 space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
            >
              <h2 className="text-4xl md:text-5xl font-normal mb-6 text-balance font-serif">
                Lorem ipsum dolor sit amet
              </h2>
              <p className="text-muted-foreground leading-relaxed text-lg">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et
                dolore magna aliqua.
              </p>
            </motion.div>

            <div className="grid sm:grid-cols-2 gap-4">
              {features.map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="flex items-center p-3 rounded-xl hover:bg-muted transition-colors duration-300 gap-2 py-1"
                >
                  <div className="w-6 h-6 bg-brand rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
                    <Check className="w-3.5 h-3.5 text-brand-foreground" strokeWidth={2.5} />
                  </div>
                  <span className="text-sm text-foreground">{feature}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
