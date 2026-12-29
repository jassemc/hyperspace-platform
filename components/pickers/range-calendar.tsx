"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { addDays, addMonths } from "@/components/booking/calendar/types"
import type { DayRange } from "@/components/pickers/day-range"
import { cn } from "@/lib/utils"

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" })
  return (day: string) => formatter.format(new Date(`${day}T12:00:00Z`))
}
const monthName = format({ month: "long", year: "numeric" })
const fullDay = format({ weekday: "long", day: "numeric", month: "long", year: "numeric" })
const shortWeekday = format({ weekday: "short" })
const longWeekday = format({ weekday: "long" })
/** Any week from a Monday on. */
const WEEK = Array.from({ length: 7 }, (_, index) => addDays("2024-01-01", index))

/** Position in a week that starts on Monday, 0 to 6. */
const weekdayIndex = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7

/** The month as weeks of seven, null outside of it. */
function monthWeeks(month: string): (string | null)[][] {
  const first = `${month}-01`
  const cells: (string | null)[] = Array(weekdayIndex(first)).fill(null)
  for (let day = first; day.startsWith(month); day = addDays(day, 1)) cells.push(day)
  while (cells.length % 7 !== 0) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7))
}

/**
 * One month to pick a first and a last day from, as on the booking page. One
 * day at a time is in the tab order; the arrow keys move it.
 */
export function RangeCalendar({
  range,
  today,
  min,
  max,
  blocked,
  note,
  month: openMonth,
  autoFocus = true,
  goesOn = false,
  onPick,
  onMonth,
  onWholeMonth,
}: Readonly<{
  range: DayRange | null
  today: string
  /** The first day that can be picked. */
  min?: string
  /** The last day that can be picked. */
  max?: string
  /** Days in between that cannot. */
  blocked?: (day: string) => boolean
  /** Said after the day, e.g. "3 free". */
  note?: (day: string) => string
  /** The month it opens on, `YYYY-MM`, instead of the chosen day's. */
  month?: string
  /** Not for a calendar that is always there. */
  autoFocus?: boolean
  /** Without a last day the range has no end, so its band has none. */
  goesOn?: boolean
  onPick: (day: string) => void
  /** Another month is shown, `YYYY-MM`. */
  onMonth?: (month: string) => void
  /** Offers the month that is shown, `YYYY-MM`, as one choice. */
  onWholeMonth?: (month: string) => void
}>) {
  const titleId = useId()
  const [cursor, setCursor] = useState(() => {
    const first = range?.from ?? (min && min > today ? min : max && max < today ? max : today)
    return openMonth && !first.startsWith(openMonth) ? `${openMonth}-01` : first
  })
  const [seenFrom, setSeenFrom] = useState(range?.from)
  // Follow a first day chosen outside the grid, by a shortcut.
  if (range?.from !== seenFrom) {
    setSeenFrom(range?.from)
    if (range) setCursor(range.from)
  }
  const month = cursor.slice(0, 7)
  /** No month further that way has a day to pick. */
  const closed = (delta: number) =>
    delta < 0 ? Boolean(min && month <= min.slice(0, 7)) : Boolean(max && month >= max.slice(0, 7))
  const moveTo = (day: string) => {
    setCursor(day)
    if (day.slice(0, 7) !== month) onMonth?.(day.slice(0, 7))
  }

  // Focus follows the cursor on opening and after a key, not after the month arrows, which keep it.
  const cursorRef = useRef<HTMLButtonElement>(null)
  const moveFocus = useRef(false)
  useEffect(() => {
    if (autoFocus) cursorRef.current?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on opening
  }, [])
  useEffect(() => {
    if (moveFocus.current) cursorRef.current?.focus()
    moveFocus.current = false
  }, [cursor])

  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      Home: () => addDays(cursor, -weekdayIndex(cursor)),
      End: () => addDays(cursor, 6 - weekdayIndex(cursor)),
      PageUp: () => addMonths(cursor, -1),
      PageDown: () => addMonths(cursor, 1),
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    const day = move()
    if (day === cursor || (day.slice(0, 7) !== month && closed(day < cursor ? -1 : 1))) return
    moveFocus.current = true
    moveTo(day)
  }

  const arrow = (label: string, delta: -1 | 1) => {
    const off = closed(delta)
    return (
      <button
        type="button"
        aria-label={label}
        aria-disabled={off || undefined}
        onClick={() => !off && moveTo(addMonths(cursor, delta))}
        className={cn(
          "flex size-11 items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
          off ? "cursor-not-allowed opacity-40" : "cursor-pointer hover:bg-secondary"
        )}
      >
        {delta < 0 ? <ChevronLeft aria-hidden className="size-4" /> : <ChevronRight aria-hidden className="size-4" />}
      </button>
    )
  }
  const last = range && (range.to ?? (goesOn ? null : range.from))

  return (
    <div>
      <div className="flex items-center justify-between">
        {arrow("Previous month", -1)}
        <h4 id={titleId} aria-live="polite" className="font-bold">{monthName(`${month}-01`)}</h4>
        {arrow("Next month", 1)}
      </div>
      {onWholeMonth && (
        <button
          type="button"
          aria-label={`Whole month, ${monthName(`${month}-01`)}`}
          onClick={() => onWholeMonth(month)}
          className="mx-auto mb-2 block h-9 cursor-pointer rounded-full bg-secondary px-4 text-sm font-semibold text-primary outline-none transition-colors hover:bg-primary/15 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          Whole month
        </button>
      )}
      <table role="grid" aria-labelledby={titleId} onKeyDown={onKeyDown} className="mt-1 w-full table-fixed border-collapse">
        <thead>
          <tr>
            {WEEK.map((day) => (
              <th key={day} scope="col" abbr={longWeekday(day)} className="pb-1 text-xs font-semibold text-muted-foreground">
                {shortWeekday(day)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(month).map((week, row) => (
            <tr key={row}>
              {week.map((day, column) => {
                if (!day) return <td key={column} />
                const isFrom = day === range?.from
                const isLast = day === last
                const off = Boolean((min && day < min) || (max && day > max) || blocked?.(day))
                const about = note?.(day)
                const inside = Boolean(range && day >= range.from && (!last || day <= last))
                return (
                  <td
                    key={column}
                    role="gridcell"
                    aria-selected={inside}
                    className={cn(
                      "p-0 py-0.5",
                      inside && !(isFrom && isLast) && "bg-secondary bg-clip-content",
                      isFrom && "rounded-l-full",
                      isLast && "rounded-r-full"
                    )}
                  >
                    <button
                      ref={day === cursor ? cursorRef : undefined}
                      type="button"
                      tabIndex={day === cursor ? 0 : -1}
                      aria-label={about ? `${fullDay(day)}, ${about}` : fullDay(day)}
                      aria-current={day === today ? "date" : undefined}
                      aria-disabled={off || undefined}
                      onClick={() => {
                        if (off) return
                        setCursor(day)
                        onPick(day)
                      }}
                      className={cn(
                        "mx-auto flex aspect-square w-full max-w-11 cursor-pointer items-center justify-center rounded-full text-sm font-semibold tabular-nums outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                        isFrom || isLast ? "bg-primary text-primary-foreground" : !off && "hover:bg-primary/15",
                        day < today && !isFrom && !isLast && "font-normal text-muted-foreground",
                        off && "cursor-not-allowed",
                        off && !isFrom && !isLast && "opacity-40",
                        day === today && !isFrom && !isLast && "ring-1 ring-foreground/25 ring-inset"
                      )}
                    >
                      {Number(day.slice(8))}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
