"use client"

import { useReducedMotionPreference } from "@/lib/preferences"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"

const FlowerCanvas = dynamic(() => import("./flower-canvas"), { ssr: false })

type FlowerAccentProps = {
  className?: string
}

export function FlowerAccent({ className = "" }: FlowerAccentProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isNearViewport, setIsNearViewport] = useState(false)
  const [isTabVisible, setIsTabVisible] = useState(true)
  const prefersReducedMotion = useReducedMotionPreference()

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver(
          ([entry]) => setIsNearViewport(Boolean(entry?.isIntersecting)),
          { rootMargin: "160px 0px" },
        )
      : null
    observer?.observe(container)
    const initialFrame = window.requestAnimationFrame(() => {
      setIsTabVisible(document.visibilityState === "visible")
      if (!observer) setIsNearViewport(true)
    })

    const updateVisibility = () => setIsTabVisible(document.visibilityState === "visible")
    document.addEventListener("visibilitychange", updateVisibility)

    return () => {
      window.cancelAnimationFrame(initialFrame)
      observer?.disconnect()
      document.removeEventListener("visibilitychange", updateVisibility)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none absolute [&_canvas]:h-full [&_canvas]:w-full ${className}`}
      aria-hidden="true"
    >
      {isNearViewport && (
        <FlowerCanvas animate={prefersReducedMotion !== true && isTabVisible} />
      )}
    </div>
  )
}
