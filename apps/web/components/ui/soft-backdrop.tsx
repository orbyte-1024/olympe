"use client"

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
  { className: "right-[3%] top-[9%] hidden sm:block", color: FLOWER_COLORS[0] },
  { className: "right-[2%] top-[62%] hidden lg:block", color: FLOWER_COLORS[1] },
  { className: "left-[2%] bottom-[4%]", color: FLOWER_COLORS[2] },
]

/**
 * The page background used everywhere instead of a photo: a principles backdrop drifting slowly
 * (stilled by reduced motion) and a few flowers. No entrance animation. Flowers carry
 * data-flower so a page can move them on scroll.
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
  return (
    <div aria-hidden="true" className={`pointer-events-none ${fixed ? "fixed" : "absolute"} inset-0 -z-10 overflow-hidden bg-background`}>
      <div className="absolute -inset-[10%] motion-safe:animate-[drift_30s_ease-in-out_infinite_alternate]" style={{ backgroundImage: BACKDROPS[name] }} />
      {flowers.map((flower) => (
        <div key={flower.className} data-flower className={`absolute ${flower.className} h-10 w-10 opacity-90 sm:h-14 sm:w-14`}>
          <Flower color={flower.color} className="h-full w-full" />
        </div>
      ))}
    </div>
  )
}
