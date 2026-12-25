import { formatCalendarDate } from "@/lib/format"

/**
 * The days a lead asked for: one day, or a range whose last day is inclusive.
 * Null when none was given.
 */
export function formatRequestedDates(start: string | null, end: string | null): string | null {
  if (!start) return null
  const first = formatCalendarDate(start)
  return end && end !== start ? `${first} – ${formatCalendarDate(end)}` : first
}

/** The end to keep once the start changes; "" clears it. */
export function endAfterStartChange(start: string, end: string): string {
  return start && end >= start ? end : ""
}
