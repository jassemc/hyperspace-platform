import type { CSSProperties } from "react"
import { cn } from "@/lib/utils"

/** Kept to the edges, clear of the form. Some need a wide or a tall screen for that. */
const STARS = [
  { left: "9%", top: "15%", size: 7, tall: true },
  { left: "27%", top: "6%", size: 11, bright: true },
  { left: "39%", top: "13%", size: 6, tall: true },
  { left: "68%", top: "5%", size: 7 },
  { left: "79%", top: "13%", size: 6, tall: true },
  { left: "91%", top: "8%", size: 12 },
  { left: "14%", top: "86%", size: 10, tall: true },
  { left: "36%", top: "82%", size: 6, tall: true },
  { left: "63%", top: "87%", size: 7, bright: true, tall: true },
  { left: "88%", top: "83%", size: 9, tall: true },
  { left: "5%", top: "40%", size: 9, beside: true },
  { left: "8%", top: "66%", size: 6, beside: true },
  { left: "94%", top: "47%", size: 6, beside: true },
  { left: "92%", top: "68%", size: 10, bright: true, beside: true },
]

/** They burn out above the form. The last one is gone 5 seconds after the page opens. */
const METEORS = [
  { right: "8%", top: "2%", tail: 120, fall: 260, delay: 1 },
  { right: "48%", top: "1%", tail: 90, fall: 200, delay: 2.3 },
  { right: "22%", top: "6%", tail: 140, fall: 240, delay: 3.5 },
]

/** The sky behind the login form: stars light up one after the other, three meteors pass, and then it is still. */
export function Stars() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      {STARS.map(({ left, top, size, bright, beside, tall }, i) => (
        <svg
          key={left}
          viewBox="0 0 10 10"
          width={size}
          height={size}
          style={{ left, top, animationDelay: `${0.2 + ((i * 5) % STARS.length) * 0.12}s` }}
          className={cn(
            "absolute motion-safe:animate-star",
            bright ? "fill-amber-400" : "fill-primary/35",
            beside && "hidden xl:block",
            tall && "[@media(max-height:799px)]:hidden",
          )}
        >
          <path d="M5 0Q5.6 4.4 10 5Q5.6 5.6 5 10Q4.4 5.6 0 5Q4.4 4.4 5 0Z" />
        </svg>
      ))}
      <div className="absolute inset-0 overflow-hidden motion-reduce:hidden">
        {METEORS.map(({ right, top, tail, fall, delay }) => (
          <span key={right} className="absolute rotate-[150deg]" style={{ right, top }}>
            <span
              data-meteor
              className="block h-0.5 animate-meteor rounded-full bg-linear-to-r from-transparent to-primary/80"
              style={{ width: tail, "--fall": `${fall}px`, animationDelay: `${delay}s` } as CSSProperties}
            />
          </span>
        ))}
      </div>
    </div>
  )
}
