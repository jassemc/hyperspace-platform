"use client"

import { useEffect, useState } from "react"
import { MAX_RANGE_MS } from "@/components/booking/calendar/types"
import { toAvailability, type Availability } from "@/lib/availability"
import { getResourceAvailability } from "@/lib/service"
import { wallClockToUtcMs } from "@/lib/slots"
import { availabilityOf, wholeMonth } from "./open-times"

export const monthOf = (date: string) => date.slice(0, 7)

/**
 * "YYYY-MM" as its first instant, and the first instant of the month
 * after — clamped to 31 days.
 *
 * A calendar month's wall-clock span is not always exactly N*24h: a
 * 31-day month that contains a DST fall-back (e.g. October in any
 * Europe/* zone that observes one) is 31 days and one hour wide, which is
 * over the endpoint's cap and 422s the whole month. The clamp is safe
 * against the server's own day enumeration — it emits days up to the
 * local day of `to - 1ms`, so an upper bound short of the next month's
 * midnight still includes the 31st.
 */
function monthRange(month: string, timeZone: string): { from: string; to: string } {
  const [year, m] = month.split("-").map(Number)
  const first = `${month}-01`
  const nextMonth = new Date(Date.UTC(year, m, 1))
  const next = `${nextMonth.getUTCFullYear()}-${String(
    nextMonth.getUTCMonth() + 1
  ).padStart(2, "0")}-01`
  const fromMs = wallClockToUtcMs(first, "00:00", timeZone)
  const toMs = Math.min(wallClockToUtcMs(next, "00:00", timeZone), fromMs + MAX_RANGE_MS)
  return {
    from: new Date(fromMs).toISOString(),
    to: new Date(toMs).toISOString(),
  }
}

/** When a room is open and taken over a month. Reads it again when `reloadOn` changes. */
export function useMonthAvailability({
  resourceId,
  month,
  timeZone,
  excludeBookingId,
  reloadOn,
}: {
  resourceId: string
  /** "YYYY-MM" */
  month: string
  timeZone: string
  excludeBookingId?: string
  reloadOn?: unknown
}) {
  const [availability, setAvailability] = useState<Availability | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!resourceId) {
      setAvailability(null)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setFailed(false)
    const { from, to } = monthRange(month, timeZone)
    getResourceAvailability({ id: resourceId, from, to, excludeBookingId })
      .then((data) => {
        if (cancelled) return
        const loaded = toAvailability(data)
        setAvailability({ ...loaded, days: wholeMonth(loaded.days, month) })
      })
      .catch((error) => {
        if (cancelled) return
        console.error("Failed to load availability", error)
        // What was loaded before can be wrong by now, and would stop a good time.
        setAvailability(null)
        setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [resourceId, month, timeZone, excludeBookingId, reloadOn])

  return { availability: availabilityOf(availability, resourceId), loading, failed }
}
