"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getResourceAvailability } from "@/lib/service"
import { toAvailability, type Availability } from "@/lib/availability"
import type { AvailabilityDayDto } from "@/lib/service/HsService"
import {
  durationChoices,
  freeRangesForDay,
  startOptionsForDuration,
  toWallClock,
  wallClockToUtcMs,
  type Slot,
} from "@/lib/slots"
// Not redefined here: this is the third caller, and three copies of a
// "today, in the location's zone" helper is how one of them drifts. The
// range cap comes from the same module for the same reason — the month
// grid clamps to it too, and one of the two would drift.
import { addMonths, MAX_RANGE_MS, todayIn } from "@/components/booking/calendar/types"
import { formatTimeOfDay } from "@/lib/format"
import { cn } from "@/lib/utils"
import { draftDurationMinutes } from "./slot-draft"

export interface SlotValue {
  /** Wall-clock in the location's zone, "YYYY-MM-DDTHH:mm" — the shape
   *  actions.ts:toUtcIso reads, paired with the hidden timeZone field. */
  startsAt: string
  endsAt: string
}

const monthOf = (date: string) => date.slice(0, 7)

/**
 * "YYYY-MM" as its first instant, and the first instant of the month
 * after — clamped to 31 days.
 *
 * A calendar month's wall-clock span is not always exactly N*24h: a
 * 31-day month that contains a DST fall-back (e.g. October in any
 * Europe/* zone that observes one) is 31 days and one hour wide, which is
 * over the endpoint's cap and 422s the whole month. The clamp is safe
 * against the server's own day enumeration — it emits days up to the
 * local day of `to - 1ms`, so an upper bound short of the next month's
 * midnight still includes the 31st.
 */
function monthRange(month: string, timeZone: string): { from: string; to: string } {
  const [year, m] = month.split("-").map(Number)
  const first = `${month}-01`
  const nextMonth = new Date(Date.UTC(year, m, 1))
  const next = `${nextMonth.getUTCFullYear()}-${String(
    nextMonth.getUTCMonth() + 1
  ).padStart(2, "0")}-01`
  const fromMs = wallClockToUtcMs(first, "00:00", timeZone)
  const toMs = Math.min(wallClockToUtcMs(next, "00:00", timeZone), fromMs + MAX_RANGE_MS)
  return {
    from: new Date(fromMs).toISOString(),
    to: new Date(toMs).toISOString(),
  }
}

const PERIODS = ["Morning", "Afternoon", "Evening"] as const

/** Hatch of a confirmed booking on the day bar. */
const BUSY_HATCH =
  "bg-[repeating-linear-gradient(135deg,var(--color-muted-foreground)_0,var(--color-muted-foreground)_2px,transparent_2px,transparent_7px)] opacity-40"
/** Hatch of a pending website request awaiting staff (backend #34). */
const PENDING_HATCH =
  "bg-[repeating-linear-gradient(135deg,var(--color-amber-500)_0,var(--color-amber-500)_2px,transparent_2px,transparent_7px)] opacity-70"

/** Wall-clock hour (0–23) of a UTC instant in a zone. */
function hourIn(iso: string, timeZone: string): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone })
      .format(new Date(iso))
  )
}

function periodOf(slot: Slot, timeZone: string): (typeof PERIODS)[number] {
  const hour = hourIn(slot.startUtc, timeZone)
  return hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening"
}

/**
 * Whether a UTC instant survives being shown as a wall clock and read back:
 * "YYYY-MM-DDTHH:mm" is not injective across a DST fall-back — two
 * instants an hour apart can format to the same wall-clock string, and
 * wallClockToUtcMs's correction always resolves the ambiguous string to
 * the later of the two. An instant that fails this either books an hour
 * later than the button says (if it's the start) or an hour longer than
 * the duration chip says (if it's the end) — both are the same defect,
 * the button lying about what it books, just on different edges of the
 * slot.
 */
function roundTripsCleanly(iso: string, timeZone: string): boolean {
  const wallClock = toWallClock(iso, timeZone)
  const roundTripMs = wallClockToUtcMs(
    wallClock.slice(0, 10),
    wallClock.slice(11),
    timeZone
  )
  return roundTripMs === Date.parse(iso)
}

function durationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest}m`
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}

/** A local calendar date (midnight, no timezone conversion) from "YYYY-MM-DD". */
function toLocalDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day)
}

/**
 * What a day's zero free starts actually means — "N free" otherwise, so a
 * screen-reader user (and the count printed in the cell) can tell "fully
 * booked" from "closed" from "already past" instead of hearing only a date.
 */
function dayStatusLabel(
  date: string,
  count: number,
  day: AvailabilityDayDto | undefined,
  nowMs: number,
  timeZone: string
): string {
  if (count > 0) return `${count} free`
  if (!day || day.windows.length === 0) return "Closed"
  const dayEnd = Math.max(...day.windows.map((w) => wallClockToUtcMs(date, w.close, timeZone)))
  return nowMs >= dayEnd ? "Past" : "Fully booked"
}

const LONG_DAY_LABEL = new Intl.DateTimeFormat("en-GB", {
  weekday: "long", day: "numeric", month: "long", year: "numeric",
})

const MONTH_LABEL = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" })
const DAY_LABEL = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" })

/** Mon–Sun column headers (2024-01-01 is a Monday) — the public
 *  wizard's derivation, verbatim. */
const WEEKDAY_LABELS = Array.from({ length: 7 }, (_, i) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(2024, 0, 1 + i))
  )
)

/**
 * The day's shape at a glance: open windows as ground, busy blocks
 * hatched, elapsed time greyed, the chosen slot filled. Ported from the
 * public wizard's DayTimeline, which is the one element staff and
 * visitors both read the same way.
 */
function DayTimeline({
  availability,
  date,
  selected,
  timeZone,
  nowMs,
}: Readonly<{
  availability: Availability
  date: string
  selected: Slot | null
  timeZone: string
  nowMs: number
}>) {
  const day = availability.days.find((entry) => entry.date === date)
  if (!day || day.windows.length === 0) return null

  const dayStart = Math.min(
    ...day.windows.map((w) => wallClockToUtcMs(date, w.open, timeZone))
  )
  const dayEnd = Math.max(
    ...day.windows.map((w) => wallClockToUtcMs(date, w.close, timeZone))
  )
  const span = dayEnd - dayStart
  if (span <= 0) return null

  const pct = (ms: number) =>
    `${Math.min(100, Math.max(0, ((ms - dayStart) / span) * 100))}%`

  // A pending website request holds its slot like a confirmed booking
  // (backend #34) but is hatched in amber, so "asked for" reads apart
  // from "taken" while staff decide.
  const booked = availability.bookings
    .map((b) => ({
      start: Date.parse(b.startsAt),
      end: Date.parse(b.endsAt),
      pending: b.status === "pending",
    }))
    .filter((b) => b.end > dayStart && b.start < dayEnd)
  const hasPending = booked.some((b) => b.pending)

  const ticks: number[] = []
  for (let t = dayStart; t <= dayEnd; t += 2 * 3_600_000) ticks.push(t)

  return (
    <div aria-hidden="true" className="select-none">
      {/* Framed so the bar reads as a bar even when the day is fully
          open and nothing is selected — the ground shows through as the
          closed/edge colour, open windows paint clean over it. */}
      <div className="relative h-5 overflow-hidden rounded-full border border-border bg-muted">
        {day.windows.map((w) => {
          const open = wallClockToUtcMs(date, w.open, timeZone)
          const close = wallClockToUtcMs(date, w.close, timeZone)
          return (
            <div
              key={`${w.open}-${w.close}`}
              className="absolute inset-y-0 bg-background"
              style={{ left: pct(open), width: `calc(${pct(close)} - ${pct(open)})` }}
            />
          )
        })}
        {nowMs > dayStart && (
          <div
            className="absolute inset-y-0 left-0 bg-muted-foreground/15"
            style={{ width: pct(Math.min(nowMs, dayEnd)) }}
          />
        )}
        {booked.map((b) => (
          <div
            // A multi-capacity resource can hold two booked slots with
            // the same start, so the start alone isn't a unique key.
            key={`${b.start}-${b.end}`}
            className={cn("absolute inset-y-0", b.pending ? PENDING_HATCH : BUSY_HATCH)}
            style={{
              left: pct(Math.max(b.start, dayStart)),
              width: `calc(${pct(Math.min(b.end, dayEnd))} - ${pct(Math.max(b.start, dayStart))})`,
            }}
          />
        ))}
        {selected && (
          <div
            className="absolute inset-y-0 bg-primary"
            style={{
              left: pct(Date.parse(selected.startUtc)),
              width: `calc(${pct(Date.parse(selected.endUtc))} - ${pct(Date.parse(selected.startUtc))})`,
            }}
          />
        )}
      </div>
      <div className="relative mt-1 h-4 text-xs text-muted-foreground">
        {ticks.map((t) => (
          <span key={t} className="absolute -translate-x-1/2 tabular-nums" style={{ left: pct(t) }}>
            {formatTimeOfDay(new Date(t).toISOString(), timeZone)}
          </span>
        ))}
      </div>
      {hasPending && (
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className={cn("inline-block h-2.5 w-4 rounded-sm", BUSY_HATCH)} />
            Booked
          </span>
          <span className="inline-flex items-center gap-1">
            <span className={cn("inline-block h-2.5 w-4 rounded-sm", PENDING_HATCH)} />
            Pending request
          </span>
        </p>
      )}
    </div>
  )
}

/**
 * Pick a booking window from what the room is actually free for.
 *
 * Availability is fetched per resource and per displayed month, the way
 * the public wizard does — the endpoint caps a range at 31 days, so a
 * month is the natural page.
 */
export function BookingSlotPicker({
  resourceId,
  timeZone,
  value,
  onChange,
  excludeBookingId,
  reloadOn,
}: Readonly<{
  resourceId: string
  timeZone: string
  value: SlotValue | null
  onChange: (value: SlotValue | null) => void
  excludeBookingId?: string
  /** Reads the free times again when it changes. */
  reloadOn?: unknown
}>) {
  const today = todayIn(timeZone)
  const [month, setMonth] = useState(() => monthOf(value?.startsAt ?? today))
  const [date, setDate] = useState<string | null>(
    // Today until told otherwise: most bookings at the desk are for today.
    value ? value.startsAt.slice(0, 10) : today
  )
  const [availability, setAvailability] = useState<Availability | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [durationMin, setDurationMin] = useState<number | null>(() =>
    draftDurationMinutes(value)
  )

  // Captured once per mount: clips the past out of today's free ranges.
  // Not re-read on an interval — a slot list that silently drops its
  // first row mid-click is worse than one a few minutes stale.
  const [nowMs] = useState(() => Date.now())

  // The earliest navigable month: today's, unless the initial value (a
  // reschedule already in the past) starts before it — fixed at mount, not
  // re-tracked as the user pages, or paging itself would keep dragging the
  // floor backwards with them and never actually bound anything.
  const [minMonth] = useState(() => {
    const valueMonth = monthOf(value?.startsAt ?? today)
    return valueMonth < today.slice(0, 7) ? valueMonth : today.slice(0, 7)
  })

  useEffect(() => {
    if (!resourceId) {
      setAvailability(null)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setFailed(false)
    const { from, to } = monthRange(month, timeZone)
    getResourceAvailability({ id: resourceId, from, to, excludeBookingId })
      .then((data) => {
        if (cancelled) return
        setAvailability(toAvailability(data))
      })
      .catch((error) => {
        if (cancelled) return
        console.error("Failed to load availability", error)
        setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [resourceId, month, timeZone, excludeBookingId, reloadOn])

  // The invariant "a slot belongs to the resource it was picked for" lives
  // here, not in the caller: switching resources already invalidates the
  // availability fetched above, but the previously chosen startsAt/endsAt
  // would otherwise survive untouched, still paint on the new resource's
  // timeline, and 409 on submit.
  //
  // Cleared only when resourceId changed but value did NOT change in the
  // same commit — not on every resourceId change. A parent can legitimately
  // hand this component a fresh resourceId and a fresh value together in
  // one update (booking-form-dialog.tsx re-seeds both when reopened for a
  // different calendar-cell prefill, without remounting this component in
  // between); nulling that incoming value right back out would make every
  // reopen drop the cell the user actually clicked. "value's reference is
  // unchanged" is what actually distinguishes "the room changed under an
  // untouched selection" (must clear) from "the caller just handed us a new
  // pair together" (trust it) — a plain `[resourceId]` effect can't tell
  // those apart. No dependency array: it must compare against the previous
  // render's props every time, which a deps array would prevent.
  const prevResourceIdRef = useRef(resourceId)
  const prevValueRef = useRef(value)
  useEffect(() => {
    if (prevResourceIdRef.current !== resourceId && prevValueRef.current === value) {
      onChange(null)
    }
    prevResourceIdRef.current = resourceId
    prevValueRef.current = value
  })

  // A parent can hydrate an existing booking's slot only after this
  // mounts (e.g. a reschedule dialog that fetches the booking async), and
  // the once-only initializers above would then leave month/date on
  // whatever they picked at mount. Re-sync whenever the value's day
  // differs from what's shown locally; a value produced by this
  // component's own pickSlot always shares the day already picked, so
  // this never fights the user mid-pick.
  useEffect(() => {
    if (!value) return
    const valueDate = value.startsAt.slice(0, 10)
    if (valueDate === date) return
    setDate(valueDate)
    setMonth(monthOf(valueDate))
  }, [value, date])

  const durations = useMemo(
    () =>
      durationChoices(
        availability?.minDurationMin ?? null,
        availability?.maxDurationMin ?? null
      ),
    [availability?.minDurationMin, availability?.maxDurationMin]
  )

  // The resource decides the choices, so a duration picked for a previous
  // resource may not exist here — fall back to the shortest rather than
  // leaving a selection that matches no chip.
  const activeDuration =
    durationMin !== null && durations.includes(durationMin)
      ? durationMin
      : (durations[0] ?? 60)

  const freeStartsOn = useCallback(
    (day: string, minutes: number = activeDuration): Slot[] => {
      if (!availability) return []
      const dayWindows = availability.days.find((entry) => entry.date === day)
      if (!dayWindows) return []
      return startOptionsForDuration(
        freeRangesForDay(dayWindows, availability.bookings, nowMs, timeZone),
        minutes
      ).filter(
        // Both edges, not just the start: a slot whose start lands
        // outside the fall-back's repeated hour but whose end lands
        // inside it would pass a start-only check, then book an hour
        // longer than the duration chip says (the button would say "1h"
        // and book 2h). Drop the whole option if either edge is ambiguous.
        (slot) =>
          roundTripsCleanly(slot.startUtc, timeZone) &&
          roundTripsCleanly(slot.endUtc, timeZone)
      )
    },
    [availability, activeDuration, nowMs, timeZone]
  )

  const startOptions = useMemo(
    () => (date ? freeStartsOn(date) : []),
    [date, freeStartsOn]
  )

  const countByDay = useMemo(() => {
    const counts = new Map<string, number>()
    for (const day of availability?.days ?? []) {
      counts.set(day.date, freeStartsOn(day.date).length)
    }
    return counts
  }, [availability, freeStartsOn])

  const dayStatusByKey = useMemo(() => {
    const statuses = new Map<string, { count: number; label: string }>()
    for (const day of availability?.days ?? []) {
      const count = countByDay.get(day.date) ?? 0
      statuses.set(day.date, {
        count,
        label: dayStatusLabel(day.date, count, day, nowMs, timeZone),
      })
    }
    return statuses
  }, [availability, countByDay, nowMs, timeZone])

  // The month grid's cells: leading blanks align the 1st under its
  // weekday (Monday-first), then one cell per day with its free-start
  // count and status label — the public wizard's monthGrid, minus the
  // slot maths it inlined (countByDay/dayStatusByKey already hold it).
  const monthCells = useMemo(() => {
    const [year, m] = month.split("-").map(Number)
    const lead = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7
    const daysInMonth = new Date(Date.UTC(year, m, 0)).getUTCDate()
    const cells: ({ date: string; count: number; label: string } | null)[] =
      Array.from({ length: lead }, () => null)
    for (let i = 1; i <= daysInMonth; i += 1) {
      const key = `${month}-${String(i).padStart(2, "0")}`
      const entry = dayStatusByKey.get(key)
      cells.push({
        date: key,
        count: entry?.count ?? 0,
        label: entry?.label ?? "Closed",
      })
    }
    return cells
  }, [month, dayStatusByKey])

  // Where to send the user when the selected day has nothing left —
  // the month's next day with bookable time (public wizard's rule).
  const nextOpenDay = useMemo(() => {
    const open = monthCells.filter(
      (cell): cell is { date: string; count: number; label: string } =>
        cell !== null && cell.count > 0
    )
    return (
      open.find((cell) => !date || cell.date > date)?.date ?? open[0]?.date ?? null
    )
  }, [monthCells, date])

  const selectedSlot: Slot | null = useMemo(() => {
    if (!value) return null
    const [d, t] = value.startsAt.split("T")
    const [ed, et] = value.endsAt.split("T")
    return {
      startUtc: new Date(wallClockToUtcMs(d, t, timeZone)).toISOString(),
      endUtc: new Date(wallClockToUtcMs(ed, et, timeZone)).toISOString(),
    }
  }, [value, timeZone])

  const pickDay = (next: string) => {
    setDate(next)
    onChange(null)
  }

  const pickDuration = (next: number) => {
    setDurationMin(next)
    // The start stays when the room is still free that long.
    const kept = date && selectedSlot
      ? freeStartsOn(date, next).find((slot) => slot.startUtc === selectedSlot.startUtc)
      : undefined
    if (kept) pickSlot(kept)
    else onChange(null)
  }

  const pickSlot = (slot: Slot) =>
    onChange({
      startsAt: toWallClock(slot.startUtc, timeZone),
      endsAt: toWallClock(slot.endUtc, timeZone),
    })

  if (!resourceId) {
    return <p className="mt-1 text-muted-foreground">Choose a room to see when it is free.</p>
  }

  if (failed) {
    return (
      <p className="mt-1 text-muted-foreground">
        The free times could not be loaded. Use “Type a time instead”.
      </p>
    )
  }

  const shownDay = date?.startsWith(month) ? date : null
  const otherZone = Intl.DateTimeFormat().resolvedOptions().timeZone !== timeZone

  return (
    <div className="mt-2 grid gap-x-8 gap-y-6 md:grid-cols-[17.5rem_minmax(0,1fr)]">
      {/* Hand-rolled: the calendar library this replaced fought every
          container it was put in. */}
      <div className={cn(loading && "opacity-50")}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold">{MONTH_LABEL.format(new Date(`${month}-01T12:00:00Z`))}</h3>
          <div className="flex">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11"
              disabled={month <= minMonth}
              onClick={() => setMonth(addMonths(`${month}-01`, -1).slice(0, 7))}
              aria-label="Previous month"
            >
              <ChevronLeft />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11"
              onClick={() => setMonth(addMonths(`${month}-01`, 1).slice(0, 7))}
              aria-label="Next month"
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-7 text-center">
          {WEEKDAY_LABELS.map((label) => (
            <span key={label} className="pb-1 text-sm text-muted-foreground">
              {label}
            </span>
          ))}
          {monthCells.map((cell, index) =>
            cell === null ? (
              <span key={`blank-${index}`} />
            ) : (
              <button
                key={cell.date}
                type="button"
                // No counts yet while the month loads: allow the pick
                // rather than showing a dead grid on every page-turn.
                disabled={loading ? cell.date < today : cell.count === 0}
                onClick={() => pickDay(cell.date)}
                aria-label={`${LONG_DAY_LABEL.format(toLocalDate(cell.date))}, ${cell.label}${
                  date === cell.date ? ", selected" : ""
                }`}
                aria-current={cell.date === today ? "date" : undefined}
                className={cn(
                  "mx-auto flex size-10 items-center justify-center rounded-full tabular-nums outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  date === cell.date
                    ? "bg-primary font-bold text-primary-foreground"
                    : cell.count > 0 || (loading && cell.date >= today)
                      ? "font-semibold hover:bg-accent"
                      : "cursor-not-allowed text-muted-foreground/50 line-through decoration-1",
                  cell.date === today && date !== cell.date && "ring-1 ring-inset ring-foreground/40"
                )}
              >
                {Number(cell.date.slice(8, 10))}
              </button>
            )
          )}
        </div>
      </div>

      <div className={cn("min-w-0 space-y-4", loading && "pointer-events-none opacity-50")}>
        <div role="group" aria-label="How long" className="flex flex-wrap gap-2">
          {durations.map((option) => (
            <Choice key={option} active={option === activeDuration} onClick={() => pickDuration(option)}>
              {durationLabel(option)}
            </Choice>
          ))}
        </div>

        <h3 className="font-bold">
          {shownDay ? DAY_LABEL.format(new Date(`${shownDay}T12:00:00Z`)) : "Choose a day"}
        </h3>

        {availability && shownDay && (
          <DayTimeline
            availability={availability}
            date={shownDay}
            selected={selectedSlot}
            timeZone={timeZone}
            nowMs={nowMs}
          />
        )}

        {startOptions.length === 0 ? (
          <div>
            <p className="text-muted-foreground">
              {loading
                ? "Loading the free times…"
                : shownDay
                  ? `Nothing free for ${durationLabel(activeDuration)} on this day.`
                  : "Pick a day with free time."}
            </p>
            {!loading && nextOpenDay && (
              <Button
                type="button"
                variant="outline"
                size="touch"
                className="mt-3"
                onClick={() => pickDay(nextOpenDay)}
              >
                Go to {DAY_LABEL.format(new Date(`${nextOpenDay}T12:00:00Z`))}
              </Button>
            )}
          </div>
        ) : (
          <div role="group" aria-label="Free start times" className="space-y-3">
            {PERIODS.map((period) => {
              const slots = startOptions.filter((slot) => periodOf(slot, timeZone) === period)
              if (slots.length === 0) return null
              return (
                <div key={period}>
                  <h4 className="text-sm text-muted-foreground">{period}</h4>
                  <div className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
                    {slots.map((slot) => (
                      <Choice
                        key={slot.startUtc}
                        active={selectedSlot?.startUtc === slot.startUtc}
                        onClick={() => pickSlot(slot)}
                      >
                        {formatTimeOfDay(slot.startUtc, timeZone)}
                      </Choice>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
        {otherZone && (
          <p className="text-sm text-muted-foreground">These are the times at the location ({timeZone}), not yours.</p>
        )}
      </div>
    </div>
  )
}

function Choice({
  active,
  onClick,
  children,
}: Readonly<{ active: boolean; onClick: () => void; children: ReactNode }>) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-11 rounded-lg border px-3 font-semibold tabular-nums outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
        active ? "border-primary bg-primary text-primary-foreground" : "border-input hover:border-primary hover:bg-accent"
      )}
    >
      {children}
    </button>
  )
}
