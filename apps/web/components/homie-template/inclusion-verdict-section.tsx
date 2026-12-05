"use client"

import { useReducedMotionPreference } from "@/lib/preferences"

import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion"
import { useRef, useState } from "react"

const flowerPositions = [
  "left-[13%] top-[31%]",
  "right-[13%] top-[31%]",
  "left-[13%] bottom-[25%]",
  "right-[13%] bottom-[25%]",
] as const

const flowerColors = ["#7158c8", "#e84122", "#f29b18"] as const
type Flower = { position: (typeof flowerPositions)[number]; color: (typeof flowerColors)[number] }
const flowerDelays = [0, 0.06, 0.12] as const

const initialFlowers: Flower[] = [
  { position: flowerPositions[0], color: flowerColors[0] },
  { position: flowerPositions[1], color: flowerColors[1] },
  { position: flowerPositions[2], color: flowerColors[2] },
]

function randomFlowers(): Flower[] {
  const availablePositions = [...flowerPositions]

  return Array.from({ length: 3 }, () => {
    const positionIndex = Math.floor(Math.random() * availablePositions.length)
    const colorIndex = Math.floor(Math.random() * flowerColors.length)

    return {
      position: availablePositions.splice(positionIndex, 1)[0] ?? flowerPositions[0],
      color: flowerColors[colorIndex] ?? flowerColors[0],
    }
  })
}

const principles = [
  {
    title: "Perceptible",
    description:
      "Les informations restent accessibles sans dépendre d’un seul sens : le texte, le son et les repères visuels se complètent.",
    backdrop:
      "radial-gradient(ellipse at 52% 48%, rgba(243, 170, 148, 0.3), transparent 46%), radial-gradient(ellipse at 20% 12%, rgba(213, 201, 226, 0.42), transparent 48%), repeating-radial-gradient(circle at 50% 48%, transparent 0 76px, rgba(213, 201, 226, 0.11) 77px 78px)",
  },
  {
    title: "Utilisable",
    description:
      "Chaque action reste possible au clavier, au toucher et avec les technologies d’assistance.",
    backdrop:
      "radial-gradient(ellipse at 30% 55%, rgba(97, 183, 199, 0.34), transparent 42%), repeating-linear-gradient(135deg, transparent 0 92px, rgba(97, 183, 199, 0.1) 93px 94px)",
  },
  {
    title: "Compréhensible",
    description:
      "Les mots, les consignes et les erreurs indiquent clairement ce qui se passe et quoi faire.",
    backdrop:
      "radial-gradient(ellipse at 68% 42%, rgba(129, 91, 229, 0.24), transparent 38%), repeating-linear-gradient(0deg, transparent 0 78px, rgba(129, 91, 229, 0.1) 79px 80px)",
  },
  {
    title: "Robuste",
    description:
      "L’interface fonctionne avec les appareils, navigateurs et technologies d’assistance courants.",
    backdrop:
      "radial-gradient(circle at 50% 50%, rgba(104, 140, 75, 0.22), transparent 42%), radial-gradient(ellipse at 25% 80%, rgba(243, 170, 148, 0.22), transparent 50%), repeating-linear-gradient(45deg, transparent 0 110px, rgba(52, 77, 38, 0.07) 111px 112px), repeating-linear-gradient(-45deg, transparent 0 110px, rgba(52, 77, 38, 0.07) 111px 112px)",
  },
] as const

function StaticPrinciples() {
  return (
    <section aria-labelledby="static-principles-title" className="hidden bg-background px-6 py-24 motion-reduce:block">
      <div className="mx-auto max-w-6xl">
        <h2
          id="static-principles-title"
          className="mb-12 max-w-3xl text-4xl font-normal leading-tight text-balance md:text-6xl"
        >
          Un numérique accessible répond à quatre exigences.
        </h2>
        <ol className="divide-y divide-border border-y border-border">
          {principles.map(({ title, description, backdrop }, index) => (
            <li
              key={title}
              className="grid gap-3 py-7 sm:grid-cols-[4rem_minmax(0,1fr)] sm:gap-6"
              style={{ backgroundImage: backdrop }}
            >
              <span className="pt-1 text-sm tabular-nums text-muted-foreground">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="grid gap-2 md:grid-cols-2 md:gap-8">
                <h3 className="text-2xl font-medium">{title}</h3>
                <p className="max-w-xl leading-relaxed text-muted-foreground">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function ScrollPrinciples() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [flowers, setFlowers] = useState(initialFlowers)
  const activeIndexRef = useRef(0)
  const prefersReducedMotion = useReducedMotionPreference()
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  })

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    if (prefersReducedMotion) return
    const nextIndex = Math.min(principles.length - 1, Math.floor(progress * principles.length))
    if (activeIndexRef.current === nextIndex) return
    activeIndexRef.current = nextIndex
    setActiveIndex(nextIndex)
    setFlowers(randomFlowers())
  })

  const scrollToPrinciple = (index: number) => {
    const section = sectionRef.current
    if (!section) return

    const sectionTop = section.getBoundingClientRect().top + window.scrollY
    const scrollDistance = section.offsetHeight - window.innerHeight

    window.scrollTo({
      top: sectionTop + (scrollDistance * index) / (principles.length - 1),
      behavior: "smooth",
    })
  }

  const activePrinciple = principles[activeIndex] ?? principles[0]

  return (
    <section ref={sectionRef} className="relative h-[400svh] motion-reduce:hidden">
      <div className="sticky top-0 h-svh overflow-hidden bg-background">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <AnimatePresence initial={false}>
            <motion.div
              key={activeIndex}
              className="absolute inset-0"
              style={{ backgroundImage: activePrinciple.backdrop }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            />
          </AnimatePresence>
        </div>

        <div className="relative mx-auto h-full max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <nav
            aria-label="Principes d’accessibilité"
            className="absolute left-6 top-1/2 z-10 hidden w-32 -translate-y-1/2 flex-col justify-center gap-7 lg:flex"
          >
            {principles.map(({ title }, index) => (
              <button
                key={title}
                type="button"
                aria-current={activeIndex === index ? "step" : undefined}
                onClick={() => scrollToPrinciple(index)}
                className="group flex min-h-11 items-center gap-3 text-left text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                <span
                  aria-hidden="true"
                  className={`h-7 w-1 rounded-full transition-colors ${
                    activeIndex === index ? "bg-brand" : "bg-border group-hover:bg-muted-foreground"
                  }`}
                />
                <span className={activeIndex === index ? "text-foreground" : "text-muted-foreground"}>
                  {title}
                </span>
              </button>
            ))}
          </nav>

          <div className="pointer-events-none absolute inset-0 z-10">
            <p className="absolute inset-x-6 top-28 text-center text-sm text-muted-foreground">
              Quatre repères pour un numérique accessible
            </p>

            <AnimatePresence initial={false}>
              {flowers.map((flower, index) => (
                <motion.svg
                  key={`${activeIndex}-${index}`}
                  aria-hidden="true"
                  viewBox="0 0 48 48"
                  className={`absolute ${flower.position} h-12 w-12 sm:h-16 sm:w-16`}
                  initial={{ opacity: 0, scale: 0.7, rotate: -18 }}
                  animate={{ opacity: 0.9, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.7, rotate: 18 }}
                  transition={{ duration: 0.35, delay: flowerDelays[index] ?? 0, ease: "easeOut" }}
                >
                  <g fill={flower.color}>
                    {Array.from({ length: 7 }, (_, petalIndex) => (
                      <ellipse
                        key={petalIndex}
                        cx="24"
                        cy="12"
                        rx="4.5"
                        ry="9"
                        transform={`rotate(${petalIndex * (360 / 7)} 24 24)`}
                      />
                    ))}
                  </g>
                  <circle cx="24" cy="24" r="4.5" fill="#f4b52e" />
                </motion.svg>
              ))}
            </AnimatePresence>

            <div className="absolute inset-x-6 top-1/2 mx-auto flex max-w-[1200px] -translate-y-1/2 flex-col items-center justify-center text-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.article
                  key={activeIndex}
                  aria-live="polite"
                  className="w-full"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: "easeOut" }}
                >
                  <h2 className="text-[clamp(1.75rem,8.5vw,3.5rem)] font-semibold leading-[0.95] tracking-tight text-balance lg:text-[clamp(3.5rem,8vw,8rem)]">
                    {activePrinciple.title}
                  </h2>
                  <p className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
                    {activePrinciple.description}
                  </p>
                </motion.article>
              </AnimatePresence>
            </div>

            <p className="absolute inset-x-6 bottom-8 mx-auto max-w-2xl text-center text-xs leading-relaxed text-muted-foreground sm:bottom-10 sm:text-sm">
              L’inclusion se vérifie avec les personnes qui utilisent le numérique.
            </p>
          </div>

          <aside className="absolute right-5 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-center gap-3 sm:flex">
            <span className="text-[10px] tabular-nums text-muted-foreground">
              {String(activeIndex + 1).padStart(2, "0")}
            </span>
            <div
              role="progressbar"
              aria-label="Progression des principes"
              aria-valuemin={1}
              aria-valuemax={principles.length}
              aria-valuenow={activeIndex + 1}
              className="relative h-28 w-px overflow-hidden bg-border"
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 origin-top bg-brand transition-transform duration-300"
                style={{ transform: `scaleY(${(activeIndex + 1) / principles.length})` }}
              />
            </div>
            <span className="text-[10px] tabular-nums text-muted-foreground">
              {String(principles.length).padStart(2, "0")}
            </span>
          </aside>
        </div>
      </div>
    </section>
  )
}

export function InclusionVerdictSection() {
  return (
    <div id="inclusion">
      <ScrollPrinciples />
      <StaticPrinciples />
    </div>
  )
}
