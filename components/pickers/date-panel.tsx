"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { nextRange, type DayRange } from "@/components/pickers/day-range"
import { RangeCalendar } from "@/components/pickers/range-calendar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Dates by their name, over a calendar. */
export function DateShortcuts<T>({
  shortcuts,
  onPick,
  className,
}: Readonly<{ shortcuts: [string, T][]; onPick: (value: T) => void; className?: string }>) {
  if (shortcuts.length === 0) return null
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {shortcuts.map(([name, value]) => (
        <button
          key={name}
          type="button"
          onClick={() => onPick(value)}
          className="h-9 cursor-pointer rounded-full px-3 text-sm font-semibold outline-none ring-1 ring-foreground/15 transition-colors hover:bg-secondary hover:ring-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {name}
        </button>
      ))}
    </div>
  )
}

/** The booking page's calendar panel. It opens in the form, not over it, where the window would cut it off. */
function CalendarPanel<T>({
  title,
  status,
  shortcuts,
  onPick,
  onClose,
  footer,
  children,
}: Readonly<{
  title: string
  status?: string
  shortcuts: [string, T][]
  onPick: (value: T) => void
  onClose: () => void
  footer: ReactNode
  children: ReactNode
}>) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    panel.current?.scrollIntoView({ block: "nearest" })
  }, [])

  return (
    <div
      ref={panel}
      role="group"
      aria-label={title}
      data-own-escape
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      className="mt-2 w-full max-w-[22rem] scroll-my-4 rounded-3xl bg-background px-4 pt-4 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.45)] ring-1 ring-foreground/10"
    >
      <p className="text-lg font-bold">{title}</p>
      {status !== undefined && (
        <p role="status" className="mt-0.5 min-h-5 text-sm text-muted-foreground">
          {status}
        </p>
      )}
      <DateShortcuts shortcuts={shortcuts} onPick={onPick} className="mt-3" />
      {children}
      <div className="mt-2 flex items-center justify-between border-t py-3">{footer}</div>
    </div>
  )
}

const quiet = "-ml-1 rounded-full px-2 text-primary"

/** One day: a click on it is the whole choice. */
export function DayPanel({
  title,
  day,
  today,
  min,
  max,
  shortcuts,
  onPick,
  onClose,
}: Readonly<{
  title: string
  day: string
  today: string
  /** The first day that can be picked. */
  min?: string
  /** The last day that can be picked. */
  max?: string
  shortcuts: [string, string][]
  onPick: (day: string) => void
  onClose: () => void
}>) {
  return (
    <CalendarPanel
      title={title}
      shortcuts={shortcuts}
      onPick={onPick}
      onClose={onClose}
      footer={
        <Button type="button" variant="ghost" size="touch" className={quiet} onClick={onClose}>
          Cancel
        </Button>
      }
    >
      <div className="mt-3">
        <RangeCalendar range={day ? { from: day, to: null } : null} today={today} min={min} max={max} onPick={onPick} />
      </div>
    </CalendarPanel>
  )
}

/** A first and a last day. */
export function DatePanel({
  range,
  status,
  today,
  shortcuts = [],
  goesOn = false,
  onPick,
  onRemove,
  onClose,
  onDone = onClose,
  children,
}: Readonly<{
  range: DayRange | null
  /** The dates in words, and what can be clicked next. */
  status: string
  today: string
  shortcuts?: [string, DayRange][]
  /** Without a last day the dates have no end, instead of being one day. */
  goesOn?: boolean
  onPick: (range: DayRange) => void
  onRemove: () => void
  onClose: () => void
  /** Where closing alone would drop the dates. */
  onDone?: () => void
  /** More to say about the dates, under the calendar. */
  children?: ReactNode
}>) {
  return (
    <CalendarPanel
      title="Choose the dates"
      status={status}
      shortcuts={shortcuts}
      onPick={onPick}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="ghost" size="touch" className={quiet} onClick={range ? onRemove : onClose}>
            {range ? "Clear dates" : "Cancel"}
          </Button>
          <Button type="button" size="touch" className="rounded-full px-6" disabled={!range} onClick={onDone}>
            Done
          </Button>
        </>
      }
    >
      <div className="mt-3">
        <RangeCalendar goesOn={goesOn} range={range} today={today} onPick={(day) => onPick(nextRange(range, day))} />
      </div>
      {children}
    </CalendarPanel>
  )
}
