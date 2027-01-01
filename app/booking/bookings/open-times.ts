import { hoursText } from "@/app/settings/locations/week"
import { addDays, HALF_HOURS } from "@/components/booking/calendar/types"
import type { Availability } from "@/lib/availability"
import { toWallClock, type DayWindows } from "@/lib/slots"
import type { SlotDraft } from "./slot-draft"

const windowsOn = (days: DayWindows[] | undefined, date: string) => days?.find((day) => day.date === date)?.windows

/** Every day of `month`. The API leaves out the days the room is closed: here they have no opening hours. */
export function wholeMonth(days: DayWindows[], month: string): DayWindows[] {
  const all: DayWindows[] = []
  for (let date = `${month}-01`; date.startsWith(month); date = addDays(date, 1))
    all.push(days.find((day) => day.date === date) ?? { date, windows: [] })
  return all
}

/** What was loaded, unless it is about the room that was chosen before. */
export const availabilityOf = <T extends { resourceId: string }>(loaded: T | null, resourceId: string): T | null =>
  loaded?.resourceId === resourceId ? loaded : null

/**
 * The times a booking can start or end at on `date`. All of them while the
 * hours are not known, or when it is closed: none would be left to correct.
 */
export function openTimes(days: DayWindows[] | undefined, date: string, edge: "start" | "end"): string[] {
  const windows = windowsOn(days, date)
  if (!windows?.length) return HALF_HOURS
  // A room can open off the half hour.
  const edges = windows.map((window) => (edge === "start" ? window.open : window.close))
  return [...new Set([...HALF_HOURS, ...edges])]
    .filter((time) => windows.some(({ open, close }) => (edge === "start" ? time >= open && time < close : time > open && time <= close)))
    .sort()
    .map((time) => (time === "24:00" ? "00:00" : time))
}

/** From when the free times of `day` are listed: today what is left of it, any other day all of it. */
export const freeFrom = (day: string, today: string, nowMs: number) => (day === today ? nowMs : 0)

/** Where to go from a day with nothing free: the next one of the month, or the first from today on. */
export function nextFreeDay(freeByDay: Map<string, number>, month: string, day: string | null, today: string): string | null {
  const open = [...freeByDay].filter(([date, count]) => count > 0 && date.startsWith(month)).map(([date]) => date)
  return open.find((date) => !day || date > day) ?? open.find((date) => date >= today) ?? null
}

/** Whether a whole time is inside one stretch of opening hours; it can end at midnight. */
function isOpen(windows: DayWindows["windows"], { startsAt, endsAt }: SlotDraft): boolean {
  const [date, from] = startsAt.split("T")
  const to = endsAt === `${addDays(date, 1)}T00:00` ? "24:00" : endsAt.startsWith(date) ? endsAt.slice(11) : null
  return to !== null && windows.some(({ open, close }) => open <= from && to <= close)
}

/** The days a booking by the day pays for: one for each 24 hours begun. */
function daysOf({ startsAt, endsAt }: SlotDraft): string[] {
  const [first, from] = startsAt.split("T")
  const days = [first]
  for (let date = addDays(first, 1); `${date}T${from}` < endsAt; date = addDays(date, 1)) days.push(date)
  return days
}

/**
 * Why the API would refuse a time: the room is closed or taken. Null when it
 * would not, while the time is half a pair, or the day is not known.
 */
export function timeProblem(
  availability: (Pick<Availability, "days" | "bookings"> & Partial<Pick<Availability, "bookingMode">>) | null,
  time: SlotDraft | null,
  timeZone: string,
  /** An earlier try got no answer, so the booking in the way may be this one. */
  maybeSaved = false
): string | null {
  if (!time?.startsAt || !time.endsAt) return null
  const windows = windowsOn(availability?.days, time.startsAt.slice(0, 10))
  if (!availability || !windows) return null
  const daily = availability.bookingMode === "daily"
  const dates = daily ? daysOf(time) : [time.startsAt.slice(0, 10)]
  if (dates.some((date) => windowsOn(availability.days, date)?.length === 0)) return "The room is closed that day. Choose another day."
  if (!daily && !isOpen(windows, time)) return `The room is open ${hoursText(windows)} that day.`

  const clash = availability.bookings
    .map(({ startsAt, endsAt, status, blocked }) => ({ from: toWallClock(startsAt, timeZone), to: toWallClock(endsAt, timeZone), status, blocked }))
    .find(({ from, to }) => from < time.endsAt && to > time.startsAt)
  if (!clash) return null
  const [from, to] = [clash.from.slice(11), clash.to.slice(11)]
  if (clash.blocked)
    return clash.from.slice(0, 10) === clash.to.slice(0, 10)
      ? `The room is blocked from ${from} to ${to}. Choose another time.`
      : "The room is blocked at this time. Choose another day or another room."
  if (maybeSaved && clash.status !== "pending") return `Booked from ${from} to ${to} now, maybe by this booking. Look at the bookings first.`
  return clash.status === "pending"
    ? `A request is waiting for ${from} to ${to}. Answer it first, or choose another time.`
    : `Already booked from ${from} to ${to}. Choose another time.`
}

/**
 * What a visitor would be refused at this time, for staff to know before they
 * save it. The minimum notice is left out: a walk-in is always short notice.
 */
export function timeWarning(
  availability: Pick<Availability, "gaps" | "maxAdvanceDays"> | null,
  time: SlotDraft | null,
  timeZone: string,
  today: string
): string | null {
  if (!availability || !time?.startsAt || !time.endsAt) return null
  const { gaps = [], maxAdvanceDays } = availability
  const inGap = gaps.some(
    ({ startsAt, endsAt }) => toWallClock(startsAt, timeZone) < time.endsAt && toWallClock(endsAt, timeZone) > time.startsAt
  )
  if (inGap) return "This takes some of the free time the room keeps between two bookings. You can still book it."
  if (maxAdvanceDays && time.startsAt.slice(0, 10) > addDays(today, maxAdvanceDays))
    return `This is further ahead than the ${maxAdvanceDays} ${maxAdvanceDays === 1 ? "day" : "days"} set for this room. You can still book it.`
  return null
}
