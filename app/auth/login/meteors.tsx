"use client"

import { useEffect, useState, type CSSProperties } from "react"
import { onSignal } from "./mood"

/** Where each one lights up, how long its tail is, how far it falls, and when. Together they take 5 seconds. */
const SHOWER = [
  { right: "6%", top: "3%", tail: 160, fall: 330, delay: 0.5, lasts: 1.3 },
  { right: "46%", top: "-2%", tail: 100, fall: 240, delay: 1.2, lasts: 1.1 },
  { right: "24%", top: "9%", tail: 130, fall: 280, delay: 1.9, lasts: 1.2 },
  { right: "-4%", top: "14%", tail: 90, fall: 230, delay: 2.5, lasts: 1 },
  { right: "62%", top: "1%", tail: 110, fall: 220, delay: 3, lasts: 1.1 },
  { right: "14%", top: "-1%", tail: 190, fall: 380, delay: 3.6, lasts: 1.4 },
]

/** A short meteor shower behind the login form: when the page opens, and again when someone logs in. */
export function Meteors() {
  const [shower, setShower] = useState(0)

  useEffect(() => {
    const listening = new AbortController()
    onSignal("trying", () => setShower((count) => count + 1), { signal: listening.signal })
    return () => listening.abort()
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden motion-reduce:hidden">
      {SHOWER.map(({ right, top, tail, fall, delay, lasts }) => (
        <span key={`${shower}-${delay}`} className="absolute rotate-[148deg]" style={{ right, top }}>
          <span
            data-meteor
            className="block h-[3px] animate-meteor rounded-full bg-linear-to-r from-transparent to-primary opacity-0"
            style={
              {
                width: tail,
                "--fall": `${fall}px`,
                // Whoever logs in is soon gone: the second shower starts at once.
                animationDelay: `${shower ? delay - 0.5 : delay}s`,
                animationDuration: `${lasts}s`,
              } as CSSProperties
            }
          />
        </span>
      ))}
    </div>
  )
}
