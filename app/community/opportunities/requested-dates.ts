import { formatCalendarDate } from "@/lib/format"

/** Whether the days asked for span more than one. */
export function isDateRange(start: string | null, end: string | null): boolean {
  return Boolean(end) && end !== start
}

/**
 * The days a lead asked for: one day, or a range whose last day is inclusive.
 * Null when none was given.
 */
export function formatRequestedDates(start: string | null, end: string | null): string | null {
  if (!start) return null
  const first = formatCalendarDate(start)
  return isDateRange(start, end) ? `${first} – ${formatCalendarDate(end)}` : first
}

/** The end to keep once the start changes; "" clears it. */
export function endAfterStartChange(start: string, end: string): string {
  return start && end >= start ? end : ""
}

/**
 * The membership dates the convert form starts from. A first day already past
 * moves to today, and a last day that falls before it is dropped.
 */
export function onboardingDates(start: string | null, end: string | null, today: string) {
  const adjusted = start !== null && start < today
  const startsAt = start && !adjusted ? start : today
  return { startsAt, endsAt: endAfterStartChange(startsAt, end ?? ""), adjusted }
}
