"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { CalendarClock, Keyboard } from "lucide-react"
import { Button } from "@/components/ui/button"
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
// "today, in the location's zone" helper is how one of them drifts.
import { todayIn } from "@/components/booking/calendar/types"
import type { BookedSlot } from "@/lib/availability"
import { RangeCalendar } from "@/components/pickers/range-calendar"
import { cn } from "@/lib/utils"
import { DayTimeline } from "./day-timeline"
import { durationLabel, FreeTimes } from "./free-times"
import { freeFrom, nextFreeDay, timeProblem, timeWarning } from "./open-times"
import { draftDurationMinutes, moveToDay, type SlotDraft } from "./slot-draft"
import { TypedTimes } from "./typed-times"
import { monthOf, useMonthAvailability } from "./use-month-availability"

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

/**
 * What a day's zero free starts actually means — "N free" otherwise, so a
 * screen-reader user (and the count printed in the cell) can tell "fully
 * booked" from "closed" from "already past" instead of hearing only a date.
 */
function dayStatusLabel(
  date: string,
  count: number,
  day: AvailabilityDayDto | undefined,
  taken: BookedSlot[],
  nowMs: number,
  timeZone: string
): string {
  if (count > 0) return `${count} free`
  if (!day || day.windows.length === 0) return "Closed"
  const dayEnd = Math.max(...day.windows.map((w) => wallClockToUtcMs(date, w.close, timeZone)))
  if (nowMs >= dayEnd) return "Past"
  const blocked = taken.some(
    (one) => one.blocked && Date.parse(one.startsAt) < dayEnd && Date.parse(one.endsAt) > wallClockToUtcMs(date, "00:00", timeZone)
  )
  return blocked ? "Blocked or booked" : "Fully booked"
}

const DAY_LABEL = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" })

/**
 * The day in the calendar, what is taken that day on the timeline, and under it
 * the time: one of the free ones, or any other, typed.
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
  maybeSaved,
  onProblem,
}: Readonly<{
  resourceId: string
  timeZone: string
  /** Can be half a pair while it is being typed. */
  value: SlotDraft | null
  onChange: (value: SlotDraft | null) => void
  excludeBookingId?: string
  /** Reads the free times again when it changes. */
  reloadOn?: unknown
  /** An earlier try to save this new booking got no answer. */
  maybeSaved?: boolean
  /** Hears what is wrong with the time, and null once nothing is. */
  onProblem?: (problem: string | null) => void
}>) {
  const today = todayIn(timeZone)
  const [typed, setTyped] = useState(false)
  const [month, setMonth] = useState(() => monthOf(value?.startsAt || today))
  const [date, setDate] = useState<string | null>(
    // Today until told otherwise: most bookings at the desk are for today.
    value?.startsAt.slice(0, 10) || today
  )
  const { availability, loading, failed } = useMonthAvailability({ resourceId, month, timeZone, excludeBookingId, reloadOn })
  const [durationMin, setDurationMin] = useState<number | null>(() =>
    draftDurationMinutes(value)
  )

  // Captured once per mount: clips the past out of today's free ranges.
  // Not re-read on an interval — a slot list that silently drops its
  // first row mid-click is worse than one a few minutes stale.
  const [nowMs] = useState(() => Date.now())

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
    if (!value?.startsAt) return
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
        freeRangesForDay(dayWindows, availability.bookings, freeFrom(day, today, nowMs), timeZone),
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
    [availability, activeDuration, nowMs, timeZone, today]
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

  const dayStatusByKey = useMemo(
    () =>
      new Map(
        (availability?.days ?? []).map((day) => [
          day.date,
          dayStatusLabel(day.date, countByDay.get(day.date) ?? 0, day, availability?.bookings ?? [], freeFrom(day.date, today, nowMs), timeZone),
        ])
      ),
    [availability, countByDay, nowMs, timeZone, today]
  )

  // Where to send the user when the selected day has nothing left —
  // the month's next day with bookable time (public wizard's rule).
  const nextOpenDay = useMemo(() => nextFreeDay(countByDay, month, date, today), [countByDay, month, date, today])

  const selectedSlot: Slot | null = useMemo(() => {
    if (!value?.startsAt || !value.endsAt) return null
    const [d, t] = value.startsAt.split("T")
    const [ed, et] = value.endsAt.split("T")
    return {
      startUtc: new Date(wallClockToUtcMs(d, t, timeZone)).toISOString(),
      endUtc: new Date(wallClockToUtcMs(ed, et, timeZone)).toISOString(),
    }
  }, [value, timeZone])

  // Without the free times there is nothing to pick from.
  const anyTime = typed || failed
  const pickDay = (next: string) => {
    setDate(next)
    onChange(anyTime ? moveToDay(value, next) : null)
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

  const problem = timeProblem(availability, value, timeZone, maybeSaved)
  useEffect(() => onProblem?.(problem), [problem, onProblem])

  if (!resourceId) {
    return <p className="mt-1 text-muted-foreground">Choose a room to see when it is free.</p>
  }

  const shownDay = date?.startsWith(month) ? date : null
  const warning = problem ? null : timeWarning(availability, value, timeZone, today)
  const closedOn = (day: string) => availability?.days.find((entry) => entry.date === day)?.windows.length === 0
  const otherZone = Intl.DateTimeFormat().resolvedOptions().timeZone !== timeZone

  return (
    <div className="mt-2 grid gap-x-8 gap-y-6 md:grid-cols-[19.25rem_minmax(0,1fr)]">
      <div className={cn("max-w-88", loading && "opacity-50")}>
        <RangeCalendar
          range={date ? { from: date, to: null } : null}
          today={today}
          month={month}
          autoFocus={false}
          // No counts yet while the month loads: allow the pick rather than
          // showing a dead grid on every page-turn.
          // Today stays open when its free times are over: an earlier one can still be typed.
          blocked={(day) => (anyTime || day === today ? closedOn(day) : !loading && !countByDay.get(day))}
          note={loading || failed ? undefined : (day) => dayStatusByKey.get(day) ?? "Closed"}
          onPick={pickDay}
          onMonth={setMonth}
        />
      </div>

      <div className={cn("min-w-0 space-y-4", loading && "pointer-events-none opacity-50")}>
        <h3 className="font-bold">
          {shownDay ? DAY_LABEL.format(new Date(`${shownDay}T12:00:00Z`)) : "Choose a day"}
        </h3>

        {availability && shownDay && (
          <DayTimeline
            availability={availability}
            date={shownDay}
            selected={selectedSlot}
            timeZone={timeZone}
            nowMs={freeFrom(shownDay, today, nowMs)}
          />
        )}
        {/* Always there, so that it is announced. */}
        <p role="status" className={problem ? "font-semibold text-destructive" : warning ? "font-semibold" : "sr-only"}>
          {problem ?? warning}
        </p>
        {failed && <p className="text-muted-foreground">The free times could not be loaded, so a time that is taken is not marked.</p>}

        {!failed && shownDay && (
          <Button type="button" variant="outline" size="touch" className="w-full border-primary text-primary" onClick={() => setTyped((now) => !now)}>
            {typed ? <CalendarClock aria-hidden /> : <Keyboard aria-hidden />}
            {typed ? "Pick a free time" : "Type a time instead"}
          </Button>
        )}

        {anyTime ? (
          shownDay && <TypedTimes date={shownDay} days={availability?.days} value={value} onChange={onChange} />
        ) : (
          <FreeTimes
            durations={durations}
            duration={activeDuration}
            onDuration={pickDuration}
            slots={startOptions}
            selected={selectedSlot}
            onSelect={pickSlot}
            timeZone={timeZone}
            empty={
              <div>
                <p className="text-muted-foreground">
                  {loading
                    ? "Loading the free times…"
                    : shownDay
                      ? shownDay === today
                        ? `Nothing free for ${durationLabel(activeDuration)} from now on. Type the time to record an earlier one.`
                        : `Nothing free for ${durationLabel(activeDuration)} on this day.`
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
            }
          />
        )}
        {otherZone && (
          <p className="text-sm text-muted-foreground">These are the times at the location ({timeZone}), not yours.</p>
        )}
      </div>
    </div>
  )
}
