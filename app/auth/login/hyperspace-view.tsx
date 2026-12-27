"use client"

import { useEffect, useRef } from "react"
import { createHyperspace } from "./hyperspace"
import { onSignal } from "./mood"

/** The view out of the cockpit behind the login form: it leaves hyperspace when the page opens and enters it on "Log in". */
export function HyperspaceView() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const view = canvas.current
    const pen = view?.getContext("2d")
    if (!view || !pen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const space = createHyperspace()
    let frame = 0
    let last: number | null = null

    function draw(now: number) {
      if (!view || !pen) return
      space.advance(last === null ? 0 : Math.min((now - last) / 1000, 0.05))
      last = now
      const sharp = Math.min(window.devicePixelRatio, 2)
      const width = view.clientWidth
      const height = view.clientHeight
      if (view.width !== Math.round(width * sharp) || view.height !== Math.round(height * sharp)) {
        view.width = Math.round(width * sharp)
        view.height = Math.round(height * sharp)
      }
      pen.setTransform(sharp, 0, 0, sharp, 0, 0)
      pen.clearRect(0, 0, width, height)
      pen.translate(width / 2, height / 2)
      pen.strokeStyle = getComputedStyle(view).color
      pen.lineCap = "round"
      const size = Math.max(width, height) / 2
      for (const { from, to, near } of space.streaks()) {
        pen.globalAlpha = space.light * Math.min(1, Math.hypot(to.x, to.y) * 2.5) * 0.8
        pen.lineWidth = 0.75 + near * 2
        pen.beginPath()
        pen.moveTo(from.x * size, from.y * size)
        pen.lineTo(to.x * size, to.y * size)
        pen.stroke()
      }
      frame = space.resting ? 0 : requestAnimationFrame(draw)
    }
    function move() {
      if (frame) return
      last = null
      frame = requestAnimationFrame(draw)
    }
    move()

    const listening = new AbortController()
    onSignal(
      "trying",
      () => {
        space.jump()
        move()
      },
      { signal: listening.signal },
    )
    onSignal("wrong", () => space.drop(), { signal: listening.signal })
    return () => {
      cancelAnimationFrame(frame)
      listening.abort()
    }
  }, [])

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      // Fainter behind the form, so everything stays easy to read.
      className="pointer-events-none absolute inset-0 -z-10 size-full mask-[radial-gradient(ellipse_300px_290px,rgb(0_0_0/0.18)_65%,black)] text-primary"
    />
  )
}
