import { everyMinutes } from "@/components/pickers/day-time"
import { wallClockToUtcMs } from "@/lib/slots"

/** Finer than a booking: people come and go when they do. */
export const VISIT_TIMES = everyMinutes(15)

export interface VisitWindow {
  /** Wall-clock times at the location, `YYYY-MM-DDTHH:mm`; an empty end means "still here". */
  from: string
  to: string
}

/** Why these times cannot be a visit that already started, or null. */
export function visitProblem({ from, to }: VisitWindow, now: string): { from?: string; to?: string } | null {
  if (from && from > now) return { from: "This is in the future. A visit is recorded once it has started." }
  if (from && to && to <= from) return { to: "The end must be after the start." }
  return null
}

/** The instant the API is told; empty stays empty. */
export function visitInstant(wallClock: string, timeZone: string): string {
  if (!wallClock) return ""
  return new Date(wallClockToUtcMs(wallClock.slice(0, 10), wallClock.slice(11, 16), timeZone)).toISOString()
}
