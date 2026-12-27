"use client"

import { useEffect, useRef } from "react"
import { createMood, onSignal, type Face } from "./mood"
import { bodyTransform, createSpacewalk, REST, tetherPath, type Pose } from "./spacewalk"

const LEGS = {
  backLeg: { d: "M20 39L16 50", turn: ({ legs }: Pose) => `rotate(${legs.toFixed(2)} 20 39)` },
  frontLeg: { d: "M28 39L34 48", turn: ({ legs }: Pose) => `rotate(${(legs * 0.7).toFixed(2)} 28 39)` },
}

const arm = (x: number, angle: number, reach: number) =>
  `translate(${x} 28) rotate(${angle.toFixed(2)}) scale(${(1 + reach * 0.2).toFixed(3)}) translate(${-x} -28)`

const ARMS = {
  backArm: { d: "M15 28L7 35", turn: ({ arms }: Pose, { backArm, reach }: Face) => arm(15, arms + backArm, reach) },
  frontArm: {
    d: "M33 28L42 20",
    turn: ({ arms, wave }: Pose, { frontArm, reach }: Face) => arm(33, arms + wave * (1 - reach) + frontArm, reach),
  },
}

function Limbs({ parts }: Readonly<{ parts: Record<string, { d: string }> }>) {
  return Object.entries(parts).map(([name, { d }]) => (
    <g key={name} data-limb={name}>
      <path d={d} strokeWidth="9" />
      <path d={d} strokeWidth="5" className="stroke-white" />
    </g>
  ))
}

/**
 * An astronaut on a tether, tied to the end of the word it is placed in, to drag and throw.
 * It watches what happens on the login page, but not the password.
 */
export function Spacewalker() {
  const drawing = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = drawing.current
    if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const tether = svg.querySelector("[data-tether]")
    const body = svg.querySelector<SVGGElement>("[data-body]")
    const head = svg.querySelector("[data-head]")
    const eyes = svg.querySelector("[data-eyes]")
    const limbs = Object.entries({ ...LEGS, ...ARMS }).map(([name, { turn }]) => ({ turn, part: svg.querySelector(`[data-limb=${name}]`) }))
    const mood = createMood()
    const walk = createSpacewalk()
    let frame = 0
    let last: number | null = null
    let meteor: Element | null = null

    function draw(now: number) {
      // A tab that was in the background goes on where it stopped.
      if (meteor) lookAtMiddle(meteor)
      const passed = last === null ? 0 : Math.min((now - last) / 1000, 0.05)
      walk.advance(passed)
      mood.advance(passed)
      last = now
      const pose = walk.pose()
      const face = mood.face()
      tether?.setAttribute("d", tetherPath(pose.tether))
      body?.setAttribute("transform", bodyTransform(pose))
      for (const { part, turn } of limbs) part?.setAttribute("transform", turn(pose, face))
      head?.setAttribute("transform", `rotate(${face.shake.toFixed(2)} 24 24)`)
      eyes?.setAttribute(
        "transform",
        `translate(${(24 + face.eyeX * 3.4).toFixed(2)} ${(14.5 + face.eyeY * 2.6).toFixed(2)}) scale(${face.eyeSize.toFixed(3)})`,
      )
      frame = walk.resting && mood.resting && !meteor ? 0 : requestAnimationFrame(draw)
    }
    function move() {
      if (frame) return
      last = null
      frame = requestAnimationFrame(draw)
    }
    move()

    const listening = new AbortController()
    const options = { signal: listening.signal }
    const at = (event: PointerEvent) => new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM()?.inverse())

    function lookAt(x: number, y: number) {
      const box = head?.getBoundingClientRect()
      if (!box) return
      const line = new DOMPoint(x - box.x - box.width / 2, y - box.y - box.height / 2)
      const { x: along, y: down } = line.matrixTransform(new DOMMatrix().rotate(-walk.pose().tilt))
      mood.lookAlong(along, down)
      move()
    }
    function lookAtMiddle(element: Element) {
      const box = element.getBoundingClientRect()
      lookAt(box.x + box.width / 2, box.y + box.height / 2)
    }
    function watchField(field: EventTarget | null) {
      if (!(field instanceof HTMLInputElement)) return
      const isPassword = field.id === "password"
      mood.guard(!isPassword ? "look" : field.type === "password" ? "hide" : "peek")
      const box = field.getBoundingClientRect()
      const typed = isPassword ? 0 : field.value.length * 8.5
      lookAt(box.x + Math.min(16 + typed, box.width), box.y + box.height / 2)
    }

    document.addEventListener("pointermove", (event) => lookAt(event.clientX, event.clientY), options)
    document.addEventListener(
      "animationstart",
      (event) => {
        if (!(event.target instanceof Element) || !event.target.matches("[data-meteor]")) return
        meteor = event.target
        move()
      },
      options,
    )
    document.addEventListener(
      "animationend",
      (event) => {
        if (event.target !== meteor) return
        meteor = null
        watchField(document.activeElement)
      },
      options,
    )
    document.addEventListener("focusin", (event) => watchField(event.target), options)
    document.addEventListener("input", (event) => watchField(event.target), options)
    document.addEventListener(
      "focusout",
      (event) => {
        // The eye button belongs to the password: going there is still about it.
        if (event.relatedTarget instanceof HTMLElement && event.relatedTarget.getAttribute("aria-controls") === "password") return
        mood.guard("look")
        move()
      },
      options,
    )
    const password = document.getElementById("password")
    // React writes the type anew on every update, also while nobody is at the password.
    const shown = new MutationObserver(() => {
      const at = document.activeElement
      if (at === password || at?.getAttribute("aria-controls") === "password") watchField(password)
    })
    if (password) shown.observe(password, { attributeFilter: ["type"] })
    for (const signal of ["trying", "wrong"] as const) {
      onSignal(
        signal,
        () => {
          mood.signal(signal)
          move()
        },
        options,
      )
    }
    watchField(document.activeElement)

    function letGo() {
      walk.release()
      mood.hold(false)
      move()
    }
    body?.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button !== 0) return
        body.setPointerCapture(event.pointerId)
        walk.grab(at(event))
        mood.hold(true)
        move()
      },
      options,
    )
    body?.addEventListener("pointermove", (event) => walk.drag(at(event)), options)
    body?.addEventListener("pointerup", letGo, options)
    body?.addEventListener("pointercancel", letGo, options)
    // Playing must not take the cursor out of the email field.
    body?.addEventListener("mousedown", (event) => event.preventDefault(), options)

    return () => {
      cancelAnimationFrame(frame)
      listening.abort()
      shown.disconnect()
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
        <circle cx="24" cy="27" r="25" stroke="none" className="fill-transparent" />
        <rect x="9" y="22" width="30" height="17" rx="5" className="fill-waiting" />
        <Limbs parts={LEGS} />
        <rect x="14" y="22" width="20" height="20" rx="7" />
        <path d="M24 29.5l3.5 2v4l-3.5 2-3.5-2v-4z" strokeWidth="1.25" className="fill-waiting" />
        <g data-head>
          <circle cx="24" cy="14" r="12" />
          <rect x="15" y="8" width="18" height="13" rx="6" strokeWidth="1.5" className="fill-primary" />
          <g data-eyes transform="translate(24 14.5)" stroke="none">
            <ellipse cx="-3" rx="1.5" ry="2.2" />
            <ellipse cx="3" rx="1.5" ry="2.2" />
          </g>
        </g>
        <Limbs parts={ARMS} />
      </g>
    </svg>
  )
}
