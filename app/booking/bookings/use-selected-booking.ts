"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { openBookingAction } from "@/components/shell/actions"
import type { BookingDto } from "@/lib/service/HsService"

/** The current address with another booking open, or with none. */
function withBooking(params: URLSearchParams, id: string | null, tab?: string): string {
  const next = new URLSearchParams(params)
  if (id) next.set("booking", id)
  else next.delete("booking")
  // Answering the last request must not swap the list under the open booking.
  if (tab && !next.has("status")) next.set("status", tab)
  return `?${next.toString()}`
}

/**
 * The booking open beside the list, named by `?booking=` so it can be linked.
 * It changes in the browser only: the rows are on screen already, and a click
 * should not load the whole page again. A booking that is not among the rows,
 * from the search or just moved to another tab, is read on its own. The
 * calendar has no rows: it passes what it was drawn from as `version`.
 */
export function useSelectedBooking({
  rows,
  tab,
  version = rows,
  enabled,
}: Readonly<{
  rows: BookingDto[] | null
  /** The tab the list is on, kept in the address while a booking is open. */
  tab?: string
  /** New after every refresh, when the open booking is read again. */
  version?: unknown
  /** False on a member's or company's page, where nothing opens beside the list. */
  enabled: boolean
}>) {
  const params = useSearchParams()
  const id = enabled ? params.get("booking") : null
  const row = rows?.find((booking) => booking.id === id)
  const [last, setLast] = useState<{
    id: string
    booking: BookingDto | null
    /** What was on screen when it was read. */
    version: unknown
  } | null>(null)

  useEffect(() => {
    if (!id) return
    // Kept, so the panel stays while a booking that left the list is read again.
    if (row) return setLast({ id, booking: row, version })
    let stale = false
    openBookingAction(id)
      .catch(() => null)
      .then((found) => {
        if (stale) return
        // A failed second read keeps what was on screen.
        setLast((known) => ({
          id,
          booking: found?.booking ?? (known?.id === id ? known.booking : null),
          version,
        }))
      })
    return () => {
      stale = true
    }
  }, [id, row, version])

  // Opened from the search, the address names no tab: without one, answering the
  // last request would swap the list under the open booking.
  const pinned = !tab || !id || params.has("status")
  useEffect(() => {
    if (!pinned) window.history.replaceState(null, "", withBooking(params, id, tab))
  }, [pinned, params, id, tab])

  const known = row ?? (last?.id === id ? last?.booking : undefined)

  return {
    id,
    /** Undefined while loading, null when it could not be loaded. */
    booking: known,
    /** Being read again after the list changed, so its status may be out of date. */
    checking: Boolean(id && !row && last?.version !== version),
    hrefFor: (next: string) => withBooking(params, next, tab),
    select: (next: string | null) => window.history.pushState(null, "", withBooking(params, next, tab)),
  }
}
