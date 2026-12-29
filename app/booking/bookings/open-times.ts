import { hoursText } from "@/app/settings/locations/week"
import { addDays, HALF_HOURS } from "@/components/booking/calendar/types"
import type { Availability } from "@/lib/availability"
import { toWallClock, type DayWindows } from "@/lib/slots"
import type { SlotDraft } from "./slot-draft"

const windowsOn = (days: DayWindows[] | undefined, date: string) => days?.find((day) => day.date === date)?.windows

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

/** Said before saving, and when the API refuses the start. */
export const TIME_IS_OVER = "That time is over. Choose a later one."

/** How long after its start the API still takes a new booking. */
const START_GRACE_MS = 15 * 60_000

/** The first start the API takes for a new booking, `YYYY-MM-DDTHH:mm`. */
export const earliestStart = (nowMs: number, timeZone: string) => toWallClock(new Date(nowMs - START_GRACE_MS).toISOString(), timeZone)

/** The starts of a day that are not over. `earliest` is null for a booking that is there already. */
export const openStarts = (days: DayWindows[] | undefined, date: string, earliest: string | null) =>
  openTimes(days, date, "start").filter((time) => !earliest || `${date}T${time}` >= earliest)

/** Whether a whole time is inside one stretch of opening hours; it can end at midnight. */
function isOpen(windows: DayWindows["windows"], { startsAt, endsAt }: SlotDraft): boolean {
  const [date, from] = startsAt.split("T")
  const to = endsAt === `${addDays(date, 1)}T00:00` ? "24:00" : endsAt.startsWith(date) ? endsAt.slice(11) : null
  return to !== null && windows.some(({ open, close }) => open <= from && to <= close)
}

/**
 * Why the API would refuse a time: it is over, or the room is closed or taken. Null when it
 * would not, while the time is half a pair, or the day is not known.
 */
export function timeProblem(
  availability: Pick<Availability, "days" | "bookings"> | null,
  time: SlotDraft | null,
  timeZone: string,
  earliest: string | null = null
): string | null {
  if (!time?.startsAt || !time.endsAt) return null
  if (earliest && time.startsAt < earliest) return TIME_IS_OVER
  const windows = windowsOn(availability?.days, time.startsAt.slice(0, 10))
  if (!availability || !windows) return null
  if (windows.length === 0) return "The room is closed that day. Choose another day."
  if (!isOpen(windows, time)) return `The room is open ${hoursText(windows)} that day.`

  const clash = availability.bookings
    .map(({ startsAt, endsAt, status }) => ({ from: toWallClock(startsAt, timeZone), to: toWallClock(endsAt, timeZone), status }))
    .find(({ from, to }) => from < time.endsAt && to > time.startsAt)
  if (!clash) return null
  const [from, to] = [clash.from.slice(11), clash.to.slice(11)]
  return clash.status === "pending"
    ? `A request is waiting for ${from} to ${to}. Answer it first, or choose another time.`
    : `Already booked from ${from} to ${to}. Choose another time.`
}
