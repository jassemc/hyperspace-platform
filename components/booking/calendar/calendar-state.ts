import { addDays, addMonths, weekStartOf, type CalendarView, type CalendarViewState } from "./types"
import { firstParam } from "@/lib/search-params"

export const CALENDAR_VIEWS: CalendarView[] = ["day", "week", "month"]

/** 31 February parses, but as another day. */
const isDay = (value: string | undefined): value is string =>
  /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value ?? "") && addDays(value!, 0) === value

/** What the address asks for. Anything it cannot mean falls back to today. */
export function calendarState(
  params: Record<string, string | string[] | undefined>,
  today: string,
): CalendarViewState {
  const view = firstParam(params.calendarView)
  const date = firstParam(params.date)
  return {
    view: CALENDAR_VIEWS.find((known) => known === view) ?? "day",
    date: isDay(date) ? date : today,
    resourceTypeId: firstParam(params.resourceTypeId),
    resourceId: firstParam(params.resourceId),
    locationId: firstParam(params.locationId),
  }
}

/** A date is already the location's day, so no zone may shift it. */
export function dayName(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options })
    .format(new Date(`${date}T00:00:00Z`))
    .replace(",", "")
}

export function titleFor(view: CalendarView, date: string, today: string): string {
  if (view === "month") return dayName(date, { month: "long", year: "numeric" })
  const from = view === "week" ? weekStartOf(date) : date
  const to = view === "week" ? addDays(from, 6) : date
  const year = to.slice(0, 4) === today.slice(0, 4) || from.slice(0, 4) === today.slice(0, 4) ? "" : ` ${to.slice(0, 4)}`
  const dayMonth = { day: "numeric", month: "long" } as const
  if (view === "day") return dayName(date, { weekday: "long", ...dayMonth }) + year
  const start = from.slice(0, 7) === to.slice(0, 7) ? String(Number(from.slice(8))) : dayName(from, dayMonth)
  return `${start} to ${dayName(to, dayMonth)}${year}`
}

/** One day, one week or one month on or back. */
export function stepDate(view: CalendarView, date: string, direction: 1 | -1): string {
  if (view === "month") return addMonths(date, direction)
  return addDays(date, direction * (view === "week" ? 7 : 1))
}

export function weekDays(date: string): string[] {
  const monday = weekStartOf(date)
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index))
}

/** The weeks of a month from Monday; null for the days of the months around it. */
export function monthWeeks(date: string): (string | null)[][] {
  const month = date.slice(0, 7)
  const weeks: (string | null)[][] = []
  for (let monday = weekStartOf(`${month}-01`); monday.slice(0, 7) <= month; monday = addDays(monday, 7)) {
    weeks.push(weekDays(monday).map((day) => (day.startsWith(month) ? day : null)))
  }
  return weeks
}
