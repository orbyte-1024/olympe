"use client"

import { useReducedMotionPreference } from "@/lib/preferences"
import { useEffect, useState } from "react"
import Image from "next/image"
import { AnimatedText } from "./animated-text"
import { useTranslations } from "next-intl"

export function HeroSection() {
  const t = useTranslations("heroSection")
  const prefersReducedMotion = useReducedMotionPreference()
  const [isVisible, setIsVisible] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true)
    }, 100)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    let rafId: number
    let currentProgress = 0

    const handleScroll = () => {
      const scrollY = window.scrollY
      const maxScroll = 400
      const targetProgress = Math.min(scrollY / maxScroll, 1)

      const smoothUpdate = () => {
        currentProgress += (targetProgress - currentProgress) * 0.1

        if (Math.abs(targetProgress - currentProgress) > 0.001) {
          setScrollProgress(currentProgress)
          rafId = requestAnimationFrame(smoothUpdate)
        } else {
          setScrollProgress(targetProgress)
        }
      }

      cancelAnimationFrame(rafId)
      smoothUpdate()
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", handleScroll)
      cancelAnimationFrame(rafId)
    }
  }, [])

  const easeOutQuad = (t: number) => t * (2 - t)
  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

  const scale = 1 - easeOutQuad(scrollProgress) * 0.15
  const borderRadius = easeOutCubic(scrollProgress) * 48
  const heightVh = 100 - easeOutQuad(scrollProgress) * 37.5

  return (
    <section className="pt-32 pb-12 px-6 min-h-screen flex items-center relative overflow-hidden">
      <div className="absolute inset-0 top-0">
        <div
          className="relative w-full will-change-transform overflow-hidden"
          style={{
            transform: `scale(${prefersReducedMotion ? 1 : scale})`,
            borderRadius: `${prefersReducedMotion ? 0 : borderRadius}px`,
            height: `${prefersReducedMotion ? 100 : heightVh}vh`,
          }}
        >
          {prefersReducedMotion ? (
            <Image src="/images/hero-bg.png" alt="" fill priority sizes="100vw" className="object-cover" />
          ) : (
            <video
              className="absolute inset-0 h-full w-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              poster="/images/hero-bg.png"
              aria-hidden="true"
            >
              <source src="/videos/inclusion-hero.mp4" type="video/mp4" />
            </video>
          )}
        </div>
      </div>

      <div
        className="absolute bottom-0 left-0 right-0 w-full overflow-hidden pointer-events-none z-[5] flex items-end justify-center"
        style={{
          transform: `translateY(${prefersReducedMotion ? 0 : scrollProgress * 150}px)`,
          opacity: 1 - (prefersReducedMotion ? 0 : scrollProgress * 0.8),
          height: "100%",
        }}
      >
        <span
          className="block text-white font-bold text-[28vw] sm:text-[25vw] md:text-[22vw] lg:text-[20vw] tracking-tighter select-none text-center leading-none"
          style={{ marginBottom: "0" }}
        >
          OLYMPE
        </span>
      </div>

      <div className="max-w-7xl mx-auto w-full relative z-10">
        <div className="text-center mb-12">
          <div
            className={`transition-all duration-1000 delay-[800ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"}`}
          >
            <h1 className="font-serif text-[3.5rem] sm:text-[4.5rem] md:text-[5.5rem] lg:text-[6.5rem] xl:text-[7.5rem] 2xl:text-[8.5rem] font-normal leading-tight mb-6 w-full px-4 max-w-6xl mx-auto text-balance">
              <AnimatedText text={t("title")} delay={0.3} />
            </h1>
          </div>
        </div>

        <div className="hidden flex-col items-center justify-center gap-8 xl:flex">
          <div className="relative" id="demo">
            <div
              className={`relative w-[234px] md:w-[281px] lg:w-[351px] will-change-transform transition-all duration-[1500ms] ease-out delay-500 ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-[400px]"
              }`}
            >
              <Image
                src="/images/iphone-frame.png"
                alt=""
                width={609}
                height={1243}
                priority
                className="relative z-10 h-auto w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
