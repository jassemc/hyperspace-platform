"use client"

import { useRef, useState, type KeyboardEvent } from "react"
import { Clock } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

/** The time meant by typed digits: "14" is 14:00, "143" 14:30, and "9" 09:00. */
export function findTime(times: string[], typed: string): string | undefined {
  const starting = (digits: string) => times.find((time) => time.replace(":", "").startsWith(digits))
  return (typed.length === 1 ? starting(`0${typed}`) : undefined) ?? starting(typed)
}

/** Digits typed within this long belong together. */
const TYPING_MS = 1000

/** A time from a list, in the look of the date calendar. Ten show at once; the rest scroll. */
export function TimePicker({
  label,
  value,
  times,
  onChange,
  autoFocus,
  className,
}: Readonly<{
  label: string
  value: string
  times: string[]
  onChange: (value: string) => void
  autoFocus?: boolean
  /** For the button, e.g. on a blue background. */
  className?: string
}>) {
  const [open, setOpen] = useState(false)
  /** The window of the form, which cuts off what sticks out of it. */
  const [frame, setFrame] = useState<Element | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const typed = useRef({ digits: "", at: 0 })
  // A time off the half hour stays on offer.
  const options = value && !times.includes(value) ? [...times, value].sort() : times
  const start = value || options.find((time) => time >= "09:00") || options[0]
  const option = (time: string | undefined) =>
    time ? list.current?.querySelector<HTMLElement>(`[data-time="${time}"]`) : undefined

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") return setOpen(false)
    const at = options.indexOf((event.target as HTMLElement).dataset.time ?? "")
    const last = options.length - 1
    const moves: Record<string, number> = {
      ArrowUp: at - 1,
      ArrowDown: at + 1,
      PageUp: at - 10,
      PageDown: at + 10,
      Home: 0,
      End: last,
    }
    let next: string | undefined
    if (event.key in moves) {
      next = options[Math.min(last, Math.max(0, moves[event.key]))]
    } else if (/^\d$/.test(event.key)) {
      const { digits, at: before } = typed.current
      typed.current = { digits: (event.timeStamp - before < TYPING_MS ? digits : "") + event.key, at: event.timeStamp }
      next = findTime(options, typed.current.digits)
    } else {
      return
    }
    event.preventDefault()
    option(next)?.focus()
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        ref={(trigger) => setFrame(trigger?.closest("[role=dialog]") ?? null)}
        type="button"
        autoFocus={autoFocus}
        aria-haspopup="listbox"
        aria-label={`${label}: ${value || "not chosen"}`}
        className={cn(
          "flex h-11 shrink-0 cursor-pointer items-center gap-2.5 rounded-xl bg-secondary px-3.5 font-semibold tabular-nums outline-none transition-colors hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:ring-2 data-[state=open]:ring-primary",
          className
        )}
      >
        <Clock aria-hidden className="size-5 shrink-0 text-primary" />
        {value || "--:--"}
      </PopoverTrigger>
      <PopoverContent
        // Inside a form: outside it, the form would swallow every click.
        portalled={!frame}
        data-own-escape
        // Beside the button the list can slide up and down until all of it fits.
        side="right"
        align="center"
        sideOffset={8}
        collisionBoundary={frame}
        collisionPadding={12}
        aria-label={label}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          const first = option(start)
          first?.focus({ preventScroll: true })
          // Only the list moves, not the form around it, and by whole rows: four stay above.
          if (first && list.current) list.current.scrollTop = (options.indexOf(start) - 4) * first.offsetHeight
        }}
        className="overflow-hidden rounded-3xl border-0 p-0 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.45)] ring-1 ring-foreground/10"
      >
        <div
          ref={list}
          role="listbox"
          aria-label={label}
          onKeyDown={onKeyDown}
          // Ten rows of 2.25rem and the padding, or what the window leaves. That is
          // not known yet on opening, when the list scrolls to its time.
          className="relative max-h-[min(23.5rem,var(--radix-popover-content-available-height,100dvh))] w-32 overflow-y-auto overscroll-contain p-2 [scrollbar-width:thin]"
        >
          {options.map((time) => (
            <button
              key={time}
              type="button"
              role="option"
              data-time={time}
              aria-selected={time === value}
              tabIndex={time === start ? 0 : -1}
              onClick={() => {
                onChange(time)
                setOpen(false)
              }}
              className={cn(
                "flex h-9 w-full cursor-pointer items-center justify-center rounded-full text-sm font-semibold tabular-nums outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
                time === value ? "bg-primary text-primary-foreground" : "hover:bg-primary/15"
              )}
            >
              {time}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
