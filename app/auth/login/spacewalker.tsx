"use client"

import { useEffect, useRef } from "react"
import { bodyTransform, createSpacewalk, DURATION, REST, tetherPath, type Pose } from "./spacewalk"

const LIMBS = {
  backArm: { d: "M15 28L7 35", pivot: "15 28", angle: ({ arms }: Pose) => arms },
  frontArm: { d: "M33 28L42 20", pivot: "33 28", angle: ({ arms, wave }: Pose) => arms + wave },
  backLeg: { d: "M20 39L16 50", pivot: "20 39", angle: ({ legs }: Pose) => legs },
  frontLeg: { d: "M28 39L34 48", pivot: "28 39", angle: ({ legs }: Pose) => legs * 0.7 },
}

/** An astronaut on a tether, tied to the end of the word it is placed in. */
export function Spacewalker() {
  const drawing = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = drawing.current
    if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const tether = svg.querySelector("[data-tether]")
    const body = svg.querySelector("[data-body]")
    const limbs = Object.entries(LIMBS).map(([name, limb]) => ({ ...limb, part: svg.querySelector(`[data-limb=${name}]`) }))
    const poseAt = createSpacewalk()
    let frame = 0
    let last: number | null = null
    let elapsed = 0

    function draw(now: number) {
      // A tab that was in the background goes on where it stopped.
      elapsed += last === null ? 0 : Math.min((now - last) / 1000, 0.05)
      last = now
      const pose = poseAt(elapsed)
      tether?.setAttribute("d", tetherPath(pose.tether))
      body?.setAttribute("transform", bodyTransform(pose))
      for (const { part, pivot, angle } of limbs) part?.setAttribute("transform", `rotate(${angle(pose).toFixed(2)} ${pivot})`)
      if (elapsed < DURATION) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <svg
      ref={drawing}
      aria-hidden="true"
      viewBox="0 0 72 64"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute bottom-1/2 left-full h-16 w-18 overflow-visible"
    >
      <path data-tether d={tetherPath(REST.tether)} strokeWidth="1.5" className="stroke-muted-foreground" />
      <g data-body transform={bodyTransform(REST)} strokeWidth="2" className="fill-white stroke-foreground">
        <rect x="9" y="22" width="30" height="17" rx="5" className="fill-waiting" />
        {Object.entries(LIMBS).map(([name, { d }]) => (
          <g key={name} data-limb={name}>
            <path d={d} strokeWidth="9" />
            <path d={d} strokeWidth="5" className="stroke-white" />
          </g>
        ))}
        <rect x="14" y="22" width="20" height="20" rx="7" />
        <path d="M24 29.5l3.5 2v4l-3.5 2-3.5-2v-4z" strokeWidth="1.25" className="fill-waiting" />
        <circle cx="24" cy="14" r="12" />
        <rect x="15" y="8" width="18" height="13" rx="6" strokeWidth="1.5" className="fill-primary" />
        <path d="M19 13.5c.4-1.4 1.3-2.2 2.8-2.4" strokeWidth="1.75" className="stroke-white" />
      </g>
    </svg>
  )
}
