"use client"

import { motion } from "framer-motion"
import { useReducedMotionPreference } from "@/lib/preferences"

/** The four backdrops of the principles section: soft glows and a faint pattern, no photo. */
export const BACKDROPS = {
  perceivable:
    "radial-gradient(ellipse at 52% 48%, rgba(243, 170, 148, 0.3), transparent 46%), radial-gradient(ellipse at 20% 12%, rgba(213, 201, 226, 0.42), transparent 48%), repeating-radial-gradient(circle at 50% 48%, transparent 0 76px, rgba(213, 201, 226, 0.11) 77px 78px)",
  operable:
    "radial-gradient(ellipse at 30% 55%, rgba(97, 183, 199, 0.34), transparent 42%), repeating-linear-gradient(135deg, transparent 0 92px, rgba(97, 183, 199, 0.1) 93px 94px)",
  understandable:
    "radial-gradient(ellipse at 68% 42%, rgba(129, 91, 229, 0.24), transparent 38%), repeating-linear-gradient(0deg, transparent 0 78px, rgba(129, 91, 229, 0.1) 79px 80px)",
  robust:
    "radial-gradient(circle at 50% 50%, rgba(104, 140, 75, 0.22), transparent 42%), radial-gradient(ellipse at 25% 80%, rgba(243, 170, 148, 0.22), transparent 50%), repeating-linear-gradient(45deg, transparent 0 110px, rgba(52, 77, 38, 0.07) 111px 112px), repeating-linear-gradient(-45deg, transparent 0 110px, rgba(52, 77, 38, 0.07) 111px 112px)",
} as const

export type BackdropName = keyof typeof BACKDROPS

export const FLOWER_COLORS = ["#7158c8", "#e84122", "#f29b18"] as const

/** One seven-petal flower, as in the principles section. Decorative. */
export function Flower({ color, className = "" }: { color: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={className}>
      <g fill={color}>
        {Array.from({ length: 7 }, (_, index) => (
          <ellipse key={index} cx="24" cy="12" rx="4.5" ry="9" transform={`rotate(${index * (360 / 7)} 24 24)`} />
        ))}
      </g>
      <circle cx="24" cy="24" r="4.5" fill="#f4b52e" />
    </svg>
  )
}

type Placement = { className: string; color: (typeof FLOWER_COLORS)[number] }

const DEFAULT_FLOWERS: Placement[] = [
  { className: "left-[8%] top-[18%]", color: FLOWER_COLORS[0] },
  { className: "right-[9%] top-[24%]", color: FLOWER_COLORS[1] },
  { className: "left-[12%] bottom-[14%]", color: FLOWER_COLORS[2] },
]

/**
 * The page background used everywhere: a principles backdrop that fades in and drifts slowly,
 * with a few flowers that open on arrival. Fixed, so long pages keep it while they scroll.
 */
export function SoftBackdrop({
  name = "perceivable",
  flowers = DEFAULT_FLOWERS,
  fixed = true,
}: {
  name?: BackdropName
  flowers?: Placement[]
  fixed?: boolean
}) {
  const reducedMotion = useReducedMotionPreference()
  const position = fixed ? "fixed" : "absolute"

  return (
    <div aria-hidden="true" className={`pointer-events-none ${position} inset-0 -z-10 overflow-hidden bg-background`}>
      <motion.div
        className="absolute -inset-[10%]"
        style={{ backgroundImage: BACKDROPS[name] }}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: ["0%", "2%", "-1%", "0%"], y: ["0%", "-2%", "1%", "0%"] }}
        transition={reducedMotion ? { duration: 0 } : { opacity: { duration: 0.6 }, x: { duration: 30, repeat: Infinity, ease: "easeInOut" }, y: { duration: 30, repeat: Infinity, ease: "easeInOut" } }}
      />
      {flowers.map((flower, index) => (
        <motion.div
          key={flower.className}
          className={`absolute ${flower.className} h-10 w-10 sm:h-14 sm:w-14`}
          initial={reducedMotion ? false : { opacity: 0, scale: 0.6, rotate: -18 }}
          animate={{ opacity: 0.9, scale: 1, rotate: 0 }}
          transition={{ duration: 0.45, delay: reducedMotion ? 0 : 0.2 + index * 0.08, ease: "easeOut" }}
        >
          <Flower color={flower.color} className="h-full w-full" />
        </motion.div>
      ))}
    </div>
  )
}
