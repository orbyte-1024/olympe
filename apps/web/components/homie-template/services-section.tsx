"use client"

import Image from "next/image"
import { AudioLines, Keyboard, SlidersHorizontal, type LucideIcon } from "lucide-react"
import { useState, useEffect, useRef } from "react"

const services = [
  {
    icon: AudioLines,
    title: "Écouter la page",
    description: "Chaque texte se lit à voix haute, à la demande, et reprend là où vous vous êtes arrêté.",
  },
  {
    icon: Keyboard,
    title: "Naviguer sans souris",
    description: "Clavier, doigt ou voix : chaque action reste atteignable, avec un repère toujours visible.",
  },
  {
    icon: SlidersHorizontal,
    title: "Régler l'affichage",
    description: "Taille du texte, contraste et animations s'ajustent en un geste et restent mémorisés.",
  },
]

function AnimatedIcon({ Icon, delay = 0 }: { Icon: LucideIcon; delay?: number }) {
  const [isVisible, setIsVisible] = useState(false)
  const iconRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry?.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold: 0.3 },
    )

    if (iconRef.current) {
      observer.observe(iconRef.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <div ref={iconRef} className="relative">
      <Icon
        className={`text-brand h-16 w-16 ${isVisible ? "animate-draw-icon" : ""}`}
        strokeWidth={1}
        style={{
          strokeDasharray: isVisible ? undefined : 1000,
          strokeDashoffset: isVisible ? undefined : 1000,
          animationDelay: `${delay}s`,
        }}
      />
    </div>
  )
}

export function ServicesSection() {
  const [isVisible, setIsVisible] = useState(false)
  const sectionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry?.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold: 0.2 },
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <section id="how-it-works" className="py-32 px-6 pb-24 relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 flex justify-center pointer-events-none z-0">
        <span className="font-bold text-center text-[18vw] sm:text-[16vw] md:text-[14vw] lg:text-[12vw] leading-none tracking-tighter text-muted whitespace-nowrap">
          ACCESSIBLE
        </span>
      </div>

      <style jsx>{`
        @keyframes drawPath {
          from {
            stroke-dasharray: 1000;
            stroke-dashoffset: 1000;
          }
          to {
            stroke-dasharray: 1000;
            stroke-dashoffset: 0;
          }
        }
        :global(.animate-draw-icon) :global(path),
        :global(.animate-draw-icon) :global(line),
        :global(.animate-draw-icon) :global(polyline),
        :global(.animate-draw-icon) :global(circle),
        :global(.animate-draw-icon) :global(rect) {
          animation: drawPath 2s ease-out forwards;
        }
      `}</style>

      <div className="max-w-7xl mx-auto relative z-10">
        <div ref={sectionRef} className="relative px-6 lg:px-8 py-16 lg:py-10 mb-32 overflow-hidden rounded-3xl">
          <div className="absolute inset-0 w-full h-full">
            <Image
              src="/images/inclusion-footer.webp"
              alt=""
              fill
              sizes="(max-width: 1280px) 100vw, 1280px"
              className={`object-cover transition-transform duration-1000 ease-out ${
                isVisible ? "scale-100" : "scale-110"
              }`}
            />
          </div>

          {/* Text content on top */}
          <div className="relative z-10 grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div className="order-1 lg:order-1">
              <p className="text-sm uppercase tracking-[0.2em] text-white/80 font-medium mb-4">Pourquoi Olympe</p>
              <h2 className="font-sans md:text-4xl lg:text-5xl font-medium text-white text-balance mb-8 text-5xl">
                Le numérique laisse encore trop de monde de côté
              </h2>
              <div className="space-y-6 text-white/90 leading-relaxed">
                <p>
                  Un texte trop petit, une consigne en anglais, une vidéo sans sous-titres : il suffit d'un détail
                  pour qu'une démarche en ligne devienne un mur.
                </p>
                <p>
                  Olympe lève ces obstacles pour les personnes malvoyantes, sourdes, à mobilité réduite ou peu à l'aise
                  avec l'écrit, y compris avec un téléphone modeste et une connexion fragile.
                </p>
              </div>
              <div className="mt-10"></div>
            </div>
          </div>
        </div>

        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-normal mb-6 text-balance font-serif">Trois façons de lire autrement</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Écoutez, naviguez et ajustez l'interface comme vous en avez besoin, sans compte et sans réglage compliqué.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {services.map((service, index) => (
            <div
              key={index}
              className="group p-8 rounded-3xl hover:bg-muted transition-colors duration-300 text-center"
            >
              <div className="mb-6 flex justify-center">
                <AnimatedIcon Icon={service.icon} delay={index * 0.2} />
              </div>
              <h3 className="text-xl font-medium mb-3 text-foreground">{service.title}</h3>
              <p className="text-muted-foreground leading-relaxed text-sm">{service.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
