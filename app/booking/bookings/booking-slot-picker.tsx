"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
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
      <div className="relative mt-1 h-4 text-[10px] text-muted-foreground">
        {ticks.map((t) => (
          <span key={t} className="absolute -translate-x-1/2 tabular-nums" style={{ left: pct(t) }}>
            {formatTimeOfDay(new Date(t).toISOString(), timeZone)}
          </span>
        ))}
      </div>
      {hasPending && (
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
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
}: Readonly<{
  resourceId: string
  timeZone: string
  value: SlotValue | null
  onChange: (value: SlotValue | null) => void
  excludeBookingId?: string
}>) {
  const today = todayIn(timeZone)
  const [month, setMonth] = useState(() => monthOf(value?.startsAt ?? today))
  const [date, setDate] = useState<string | null>(
    value ? value.startsAt.slice(0, 10) : null
  )
  const [availability, setAvailability] = useState<Availability | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [durationMin, setDurationMin] = useState<number | null>(null)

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
  }, [resourceId, month, timeZone, excludeBookingId])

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
    (day: string): Slot[] => {
      if (!availability) return []
      const dayWindows = availability.days.find((entry) => entry.date === day)
      if (!dayWindows) return []
      return startOptionsForDuration(
        freeRangesForDay(dayWindows, availability.bookings, nowMs, timeZone),
        activeDuration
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
    onChange(null)
  }

  const pickSlot = (slot: Slot) =>
    onChange({
      startsAt: toWallClock(slot.startUtc, timeZone),
      endsAt: toWallClock(slot.endUtc, timeZone),
    })

  if (!resourceId) {
    return (
      <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
        Pick a resource to see when it is free.
      </p>
    )
  }

  if (failed) {
    return (
      <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
        Availability could not be loaded. Use “Set times manually” above.
      </p>
    )
  }

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_19rem]">
      <div className={cn("space-y-5", loading && "opacity-50")}>
        <div role="group" aria-label="Duration">
          <h3 className="text-lg font-semibold">Choose duration</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {durations.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={option === activeDuration}
                onClick={() => pickDuration(option)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
                  option === activeDuration
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input hover:border-primary/50"
                )}
              >
                {durationLabel(option)}
              </button>
            ))}
          </div>
        </div>

        {/* The public wizard's month grid, verbatim in structure and
            translated onto this app's tokens: round tinted cells for days
            with free starts, ‹ › paging, Monday-first. Hand-rolled — the
            react-day-picker this replaced fought every container it was
            put in. */}
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold capitalize">
              {new Intl.DateTimeFormat("en-US", {
                timeZone: "UTC",
                month: "long",
                year: "numeric",
              }).format(new Date(`${month}-01T12:00:00Z`))}
            </h3>
            <div className="flex gap-1">
              <button
                type="button"
                disabled={month <= minMonth}
                onClick={() => setMonth(addMonths(`${month}-01`, -1).slice(0, 7))}
                aria-label="Previous month"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-input transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:border-border/50 disabled:text-muted-foreground/40"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setMonth(addMonths(`${month}-01`, 1).slice(0, 7))}
                aria-label="Next month"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-input transition-colors hover:border-primary hover:text-primary"
              >
                ›
              </button>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-y-1 text-center">
            {WEEKDAY_LABELS.map((label) => (
              <span
                key={label}
                className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground"
              >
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
                  // While the month is in flight there are no counts yet —
                  // allow the pick (the list shows "Loading…") instead of
                  // rendering a dead grid on every page-turn.
                  disabled={loading ? cell.date < today : cell.count === 0}
                  onClick={() => pickDay(cell.date)}
                  aria-label={`${LONG_DAY_LABEL.format(toLocalDate(cell.date))} — ${
                    cell.label
                  }${date === cell.date ? ", selected" : ""}`}
                  className={cn(
                    "mx-auto flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-colors",
                    date === cell.date
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : cell.count > 0 || (loading && cell.date >= today)
                        ? "bg-primary/10 text-primary hover:bg-primary/20"
                        : "cursor-not-allowed text-muted-foreground/40",
                    cell.date === today && date !== cell.date && "ring-1 ring-foreground/25"
                  )}
                >
                  {Number(cell.date.slice(8, 10))}
                </button>
              )
            )}
          </div>
        </div>

        {availability && date && (
          <DayTimeline
            availability={availability}
            date={date}
            selected={selectedSlot}
            timeZone={timeZone}
            nowMs={nowMs}
          />
        )}
        <p className="text-xs text-muted-foreground">
          Times are the location’s, not yours ({timeZone}).
        </p>
      </div>

      <div className={cn("min-w-0", loading && "pointer-events-none opacity-50")}>
        <h3 className="text-lg font-semibold capitalize">
          {/* A date from a previously viewed month is stale here, not
              "full" — prompt for a day instead of naming it. Formatted
              in UTC from the string's own calendar day (it is already
              the location's day). */}
          {date && date.startsWith(month)
            ? new Intl.DateTimeFormat("en-US", {
                timeZone: "UTC",
                weekday: "long",
                month: "long",
                day: "numeric",
              }).format(new Date(`${date}T12:00:00Z`))
            : "Choose a day"}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {durationLabel(activeDuration)}
        </p>

        <div
          role="group"
          aria-label={date ? `Available start times for ${date}` : "Available start times"}
          className="mt-4 max-h-[26rem] space-y-4 overflow-y-auto pr-1"
        >
          {startOptions.length === 0 ? (
            <div>
              <p className="text-sm text-muted-foreground">
                {loading
                  ? "Loading…"
                  : date && date.startsWith(month)
                    ? "Nothing free that day at this length."
                    : "Pick a day with free time."}
              </p>
              {/* The public wizard's escape hatch: send the user to the
                  month's next day that still has bookable time. */}
              {!loading && nextOpenDay && (
                <button
                  type="button"
                  onClick={() => pickDay(nextOpenDay)}
                  className="mt-2 rounded-full border border-primary/40 px-4 py-1.5 text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-primary/10"
                >
                  Next available{" "}
                  {new Intl.DateTimeFormat("en-US", {
                    timeZone: "UTC",
                    month: "short",
                    day: "numeric",
                  }).format(new Date(`${nextOpenDay}T12:00:00Z`))}{" "}
                  →
                </button>
              )}
            </div>
          ) : (
            PERIODS.map((period) => {
              const slots = startOptions.filter(
                (slot) => periodOf(slot, timeZone) === period
              )
              if (slots.length === 0) return null
              return (
                <div key={period}>
                  <h4 className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
                    {period}
                  </h4>
                  <div className="mt-1.5 space-y-1.5">
                    {slots.map((slot) => {
                      const active = selectedSlot?.startUtc === slot.startUtc
                      return (
                        <button
                          key={slot.startUtc}
                          type="button"
                          aria-pressed={active}
                          onClick={() => pickSlot(slot)}
                          className={cn(
                            "w-full rounded-xl py-2.5 text-sm font-semibold tabular-nums transition-colors",
                            active
                              ? "bg-primary text-primary-foreground shadow-sm"
                              : "border border-primary/40 text-primary hover:border-primary hover:bg-primary/10"
                          )}
                        >
                          {formatTimeOfDay(slot.startUtc, timeZone)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
