"use client"

import Image from "next/image"
import { Captions, MessageSquareText, SlidersHorizontal, type LucideIcon } from "lucide-react"
import { useState, useEffect, useRef } from "react"
import { useTranslations } from "next-intl"

const services = [
  { icon: Captions, key: "listen" },
  { icon: MessageSquareText, key: "navigate" },
  { icon: SlidersHorizontal, key: "adjust" },
] as const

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
  const t = useTranslations("services")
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
        <div ref={sectionRef} className="relative flex min-h-[32rem] items-end px-6 lg:px-10 py-10 mb-32 overflow-hidden rounded-[28px]">
          <div className="absolute inset-0 w-full h-full">
            <Image
              src="/images/inclusion-coast.webp"
              alt=""
              fill
              sizes="(max-width: 1280px) 100vw, 1280px"
              className={`object-cover transition-transform duration-1000 ease-out ${
                isVisible ? "scale-100" : "scale-110"
              }`}
            />
          </div>

          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,24,31,0.3)_0%,rgba(17,24,31,0.08)_45%,rgba(17,24,31,0.2)_100%)]" />
          <div className="relative z-10 grid w-full lg:grid-cols-2 gap-8 lg:gap-20 items-end">
            <div>
              <p className="text-base font-medium text-white/90 mb-4 drop-shadow-[0_1px_8px_rgba(0,0,0,0.4)]">{t("eyebrow")}</p>
              <h2 className="font-serif font-normal text-white text-balance text-4xl md:text-5xl drop-shadow-[0_2px_12px_rgba(0,0,0,0.28)]">
                {t("title")}
              </h2>
            </div>
            <div className="space-y-4 rounded-[28px] border border-border/70 bg-background/95 p-6 leading-relaxed text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_8px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.08)] backdrop-blur-md sm:p-8">
              <p>{t("problem")}</p>
              <p className="text-muted-foreground">{t("answer")}</p>
            </div>
          </div>
        </div>

        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-normal mb-6 text-balance font-serif">{t("waysTitle")}</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed text-lg">
            {t("waysIntro")}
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
              <h3 className="text-2xl font-medium mb-3 text-foreground">{t(`items.${service.key}.title`)}</h3>
              <p className="text-muted-foreground leading-relaxed text-lg">{t(`items.${service.key}.description`)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
