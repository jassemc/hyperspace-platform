import { addDays } from "@/components/booking/calendar/types"
import { formatCalendarDate } from "@/lib/format"
import type { AvailabilityPeriodDto } from "@/lib/service/HsService"
import { toWallClock, wallClockToUtcMs } from "@/lib/slots"

/** Whole days, both included. Without a last day it goes on. */
export interface DayRange {
  from: string
  to: string | null
}

/** The range after a click on `day`: the first day, then the last, then over again. */
export function nextRange(range: DayRange | null, day: string): DayRange {
  if (!range || range.to || day < range.from) return { from: day, to: null }
  return { from: range.from, to: day }
}

const midnight = (day: string, timeZone: string) => new Date(wallClockToUtcMs(day, "00:00", timeZone)).toISOString()

/** The API's end is the first moment it is over, so the last day is the one just before. */
export function toRange({ startDate, endDate }: AvailabilityPeriodDto, timeZone: string): DayRange {
  return {
    from: toWallClock(startDate, timeZone).slice(0, 10),
    to: endDate ? toWallClock(new Date(Date.parse(endDate) - 1).toISOString(), timeZone).slice(0, 10) : null,
  }
}

/** The days as instants. A day that `old` already had keeps its exact time. */
export function toPeriod({ from, to }: DayRange, timeZone: string, old?: AvailabilityPeriodDto): AvailabilityPeriodDto {
  const before = old && toRange(old, timeZone)
  return {
    startDate: before?.from === from ? old!.startDate : midnight(from, timeZone),
    endDate: to && (before?.to === to ? old!.endDate : midnight(addDays(to, 1), timeZone)),
  }
}

export function rangeText(period: AvailabilityPeriodDto, timeZone: string): string {
  const { from, to } = toRange(period, timeZone)
  const at = (instant: string) => {
    const time = toWallClock(instant, timeZone).slice(11, 16)
    return time === "00:00" ? "" : ` at ${time}`
  }
  const first = `${formatCalendarDate(from)}${at(period.startDate)}`
  if (!to) return `From ${first}, no end`
  const last = `${formatCalendarDate(to)}${at(period.endDate!)}`
  return first === last ? `${first} only` : `${first} to ${last}`
}
