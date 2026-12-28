"use client"

import * as React from "react"
import { CalendarDays } from "lucide-react"
import { addDays, HALF_HOURS } from "@/components/booking/calendar/types"
import { DayPanel } from "@/components/form/date-panel"
import { TimePicker } from "@/components/form/time-picker"

/**
 * A wall-clock instant as the booking form means it: `YYYY-MM-DDTHH:mm`,
 * with no zone of its own. The zone it is read in is decided by the server
 * action, from the hidden `timeZone` field — see actions.ts:toUtcIso.
 */
const TIMES = HALF_HOURS

const DAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
/** "Mon 28 Dec 2026" */
const dayText = (day: string) => DAY.format(new Date(`${day}T12:00:00Z`)).replace(",", "")

function split(value: string): { date: string; time: string } {
  const [date = "", time = ""] = value.split("T")
  return { date, time: time.slice(0, 5) }
}

/**
 * The time a freshly-picked date should default to, when no time is chosen
 * yet. On `min`'s own day that must respect `min`'s time — defaulting to
 * `TIMES[18]` ("09:00") regardless, as this used to, can land before `min`
 * and produce an out-of-range pair the native `datetime-local` input this
 * replaced could never have offered (see booking-form-dialog.tsx's `startsAt`
 * handler for the symmetric case, where a stale end is cleared instead).
 *
 * If `min`'s time falls after every option on that day (i.e. past 23:30),
 * there is no valid default to offer. Returning "" and letting the caller
 * treat that as "not yet committable" is deliberate: guessing a fallback
 * here would just reintroduce the same out-of-range bug this exists to
 * fix. The pair is left empty rather than wrong; the user picks a later
 * date instead.
 */
function firstAllowedTime(
  forDate: string,
  minParts?: { date: string; time: string }
): string {
  if (!minParts || forDate !== minParts.date) return TIMES[18]
  return TIMES.find((option) => option > minParts.time) ?? ""
}

interface DateTimeFieldProps {
  id?: string
  /** Names the time, e.g. "Starts". */
  label: string
  name: string
  value: string
  onChange: (value: string) => void
  /** What it has to be after, same shape as `value`. */
  min?: string
  /** The day it is now in the zone of `value`. */
  today: string
  /** Its calendar is open. */
  picking: boolean
  onPickingChange: (picking: boolean) => void
}

export function DateTimeField({
  id,
  label,
  name,
  value,
  onChange,
  min,
  today,
  picking,
  onPickingChange,
}: Readonly<DateTimeFieldProps>) {
  const { date, time: valueTime } = split(value)
  const minParts = min ? split(min) : undefined

  // A time picked before a date can't be committed into `value` yet — emit
  // below has nowhere to put it — but discarding it outright would be
  // asymmetric with the date-first path, which keeps a default time. Held
  // here until a date makes the pair committable; reset once the field is
  // cleared from outside (e.g. the dialog reopening on a fresh "create").
  const [pendingTime, setPendingTime] = React.useState("")
  React.useEffect(() => {
    if (!value) setPendingTime("")
  }, [value])

  const time = valueTime || pendingTime

  // A time up to `min` is only invalid on `min`'s own day.
  const times =
    minParts && date && date === minParts.date
      ? TIMES.filter((option) => option > minParts.time)
      : TIMES

  const emit = (nextDate: string, nextTime: string) => {
    if (nextDate && nextTime) {
      setPendingTime("")
      onChange(`${nextDate}T${nextTime}`)
    } else {
      // Not yet committable — hold the time locally instead of the pair
      // silently collapsing to nothing.
      setPendingTime(nextTime)
      onChange("")
    }
  }

  const dateButton = React.useRef<HTMLButtonElement>(null)
  const close = () => {
    onPickingChange(false)
    // The calendar goes away with what had the focus.
    dateButton.current?.focus()
  }
  const text = date ? dayText(date) : "Choose a day"

  return (
    <div>
      {/* The value travels in the form, not in either control. Hidden
          inputs are always excluded from constraint validation (the HTML
          spec bars them outright), so `required` cannot live here — the
          create form's submit button is disabled instead when either time
          is empty; see booking-form-dialog.tsx. */}
      <input type="hidden" name={name} value={value} />
      <div className="flex items-center gap-2">
        <button
          ref={dateButton}
          id={id}
          type="button"
          aria-expanded={picking}
          aria-label={`${label}, day: ${date ? text : "not chosen"}`}
          onClick={() => onPickingChange(!picking)}
          className="flex h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-xl bg-secondary px-3.5 text-left font-semibold tabular-nums outline-none transition-colors hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-expanded:ring-2 aria-expanded:ring-primary"
        >
          <CalendarDays aria-hidden className="size-5 shrink-0 text-primary" />
          <span className="truncate">{text}</span>
        </button>
        {/* It keeps a time off the half hour on offer: a slot clicked in the calendar can start at one. */}
        <TimePicker label={`${label}, time`} value={time} times={times} onChange={(next) => emit(date, next)} />
      </div>
      {picking && (
        <DayPanel
          title={`${label} on`}
          day={date}
          today={today}
          min={minParts?.date}
          shortcuts={
            minParts?.date
              ? [["Same day", minParts.date], ["Next day", addDays(minParts.date, 1)]]
              : [["Today", today], ["Tomorrow", addDays(today, 1)]]
          }
          onPick={(next) => {
            emit(next, time || firstAllowedTime(next, minParts))
            close()
          }}
          onClose={close}
        />
      )}
    </div>
  )
}
