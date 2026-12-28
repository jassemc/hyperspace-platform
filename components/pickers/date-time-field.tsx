"use client"

import { useEffect, useState } from "react"
import { addDays, HALF_HOURS } from "@/components/booking/calendar/types"
import { DayPanel } from "@/components/pickers/date-panel"
import { DayButton, useDayPanel } from "@/components/pickers/day-button"
import { allowedTimes, timeOn } from "@/components/pickers/day-time"
import { TimePicker } from "@/components/pickers/time-picker"

const DAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
/** "Mon 28 Dec 2026" */
const dayText = (day: string) => DAY.format(new Date(`${day}T12:00:00Z`)).replace(",", "")

/**
 * A day and a time, `YYYY-MM-DDTHH:mm`, with no zone of its own: the zone it is
 * read in is decided where the form is saved.
 */
export function DateTimeField({
  id,
  label,
  name,
  value,
  onChange,
  after,
  until,
  today,
  times = HALF_HOURS,
  clearable = false,
}: Readonly<{
  id?: string
  /** Names the time, e.g. "Starts". */
  label: string
  name: string
  value: string
  onChange: (value: string) => void
  /** What it has to be later than, same shape as `value`. */
  after?: string
  /** What it cannot be later than, same shape as `value`. */
  until?: string
  /** The day it is now in the zone of `value`. */
  today: string
  /** The times on offer. */
  times?: string[]
  clearable?: boolean
}>) {
  const { open, field, button, toggle, close } = useDayPanel()
  const [date = "", valueTime = ""] = value.split("T")
  const firstDay = after?.slice(0, 10)
  const lastDay = until?.slice(0, 10)

  // A time picked before a day cannot go into `value` yet. It is held here
  // until a day comes, and dropped when the field is emptied from outside.
  const [pendingTime, setPendingTime] = useState("")
  useEffect(() => {
    if (!value) setPendingTime("")
  }, [value])
  const time = valueTime.slice(0, 5) || pendingTime

  const emit = (nextDate: string, nextTime: string) => {
    const whole = nextDate && nextTime
    setPendingTime(whole ? "" : nextTime)
    onChange(whole ? `${nextDate}T${nextTime}` : "")
  }
  const shortcuts: [string, string][] = firstDay
    ? [["Same day", firstDay], ["Next day", addDays(firstDay, 1)]]
    : [["Yesterday", addDays(today, -1)], ["Today", today], ["Tomorrow", addDays(today, 1)]]

  return (
    <div ref={field}>
      {/* The value travels in the form, not in either control. Hidden inputs are
          never validated, so a form that needs it disables its save button. */}
      <input type="hidden" name={name} value={value} />
      <div className="flex items-center gap-2">
        <DayButton
          ref={button}
          id={id}
          label={`${label}, day`}
          text={date && dayText(date)}
          placeholder="Choose a day"
          open={open}
          onClick={toggle}
          onClear={clearable ? () => emit("", "") : undefined}
          className="flex-1"
        />
        {/* It keeps a time that is not on the list on offer: a slot clicked in the calendar can start at one. */}
        <TimePicker label={`${label}, time`} value={time} times={allowedTimes(times, date, { after, until })} onChange={(next) => emit(date, next)} />
      </div>
      {open && (
        <DayPanel
          title={`${label} on`}
          day={date}
          today={today}
          min={firstDay}
          max={lastDay}
          // Yesterday is only worth a button for what already happened.
          shortcuts={shortcuts.filter(([name, day]) => (lastDay ? day <= lastDay : name !== "Yesterday"))}
          onPick={(next) => {
            emit(next, timeOn(times, next, time, { after, until }))
            close()
          }}
          onClose={close}
        />
      )}
    </div>
  )
}
