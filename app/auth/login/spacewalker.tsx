"use client"

import { useEffect, useRef } from "react"
import { bodyTransform, createSpacewalk, REST, tetherPath, type Pose } from "./spacewalk"

const LIMBS = {
  backArm: { d: "M15 28L7 35", pivot: "15 28", angle: ({ arms }: Pose) => arms },
  frontArm: { d: "M33 28L42 20", pivot: "33 28", angle: ({ arms, wave }: Pose) => arms + wave },
  backLeg: { d: "M20 39L16 50", pivot: "20 39", angle: ({ legs }: Pose) => legs },
  frontLeg: { d: "M28 39L34 48", pivot: "28 39", angle: ({ legs }: Pose) => legs * 0.7 },
}

/** An astronaut on a tether, tied to the end of the word it is placed in, to drag and throw. */
export function Spacewalker() {
  const drawing = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = drawing.current
    if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const tether = svg.querySelector("[data-tether]")
    const body = svg.querySelector<SVGGElement>("[data-body]")
    const limbs = Object.entries(LIMBS).map(([name, limb]) => ({ ...limb, part: svg.querySelector(`[data-limb=${name}]`) }))
    const walk = createSpacewalk()
    let frame = 0
    let last: number | null = null

    function draw(now: number) {
      // A tab that was in the background goes on where it stopped.
      walk.advance(last === null ? 0 : Math.min((now - last) / 1000, 0.05))
      last = now
      const pose = walk.pose()
      tether?.setAttribute("d", tetherPath(pose.tether))
      body?.setAttribute("transform", bodyTransform(pose))
      for (const { part, pivot, angle } of limbs) part?.setAttribute("transform", `rotate(${angle(pose).toFixed(2)} ${pivot})`)
      frame = walk.resting ? 0 : requestAnimationFrame(draw)
    }
    function move() {
      if (frame) return
      last = null
      frame = requestAnimationFrame(draw)
    }
    move()

    const at = (event: PointerEvent) => new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM()?.inverse())
    const listening = new AbortController()
    const on = (type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel", handle: (event: PointerEvent) => void) =>
      body?.addEventListener(type, handle, { signal: listening.signal })
    on("pointerdown", (event) => {
      if (event.button !== 0) return
      body?.setPointerCapture(event.pointerId)
      walk.grab(at(event))
      move()
    })
    on("pointermove", (event) => walk.drag(at(event)))
    on("pointerup", () => walk.release())
    on("pointercancel", () => walk.release())
    // Playing must not take the cursor out of the email field.
    body?.addEventListener("mousedown", (event) => event.preventDefault(), { signal: listening.signal })

    return () => {
      cancelAnimationFrame(frame)
      listening.abort()
    }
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
      <g
        data-body
        transform={bodyTransform(REST)}
        strokeWidth="2"
        className="touch-none fill-white stroke-foreground motion-safe:pointer-events-auto motion-safe:cursor-grab motion-safe:active:cursor-grabbing"
      >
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
