import { addDays } from "@/components/booking/calendar/types"
import type { DayRange } from "@/components/pickers/day-range"
import { formatCalendarDate } from "@/lib/format"
import { toWallClock, wallClockToUtcMs } from "@/lib/slots"

/** What a date filter puts in the URL: instants, the end being the first one that is out. */
export interface DateRangeValue {
  fromIso?: string
  toIso?: string
}

/** The days filtered on, both included. An old link can leave one of them empty. */
export interface FilterDays {
  from: string
  to: string
}

export function toDays(fromIso: string | undefined, toIso: string | undefined, timeZone: string): FilterDays {
  const day = (instant: number) => (Number.isNaN(instant) ? "" : toWallClock(new Date(instant).toISOString(), timeZone).slice(0, 10))
  return {
    from: fromIso ? day(Date.parse(fromIso)) : "",
    to: toIso ? day(Date.parse(toIso) - 1) : "",
  }
}

export function toInstants({ from, to }: DayRange, timeZone: string): Required<DateRangeValue> {
  const midnight = (day: string) => new Date(wallClockToUtcMs(day, "00:00", timeZone)).toISOString()
  return { fromIso: midnight(from), toIso: midnight(addDays(to ?? from, 1)) }
}

/** Today and the `days` before it. */
export function lastDays(days: number, today: string): FilterDays {
  return { from: addDays(today, -days), to: today }
}

export function rangeText({ from, to }: FilterDays): string {
  if (!from && !to) return ""
  if (!to) return `From ${formatCalendarDate(from)}`
  if (!from) return `Until ${formatCalendarDate(to)}`
  return from === to ? formatCalendarDate(from) : `${formatCalendarDate(from)} to ${formatCalendarDate(to)}`
}
