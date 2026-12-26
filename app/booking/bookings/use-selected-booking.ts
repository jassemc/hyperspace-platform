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
 * from the search or just moved to another tab, is read on its own. Without a
 * tab, on a member's or company's page, nothing opens beside the list.
 */
export function useSelectedBooking(rows: BookingDto[] | null, tab?: string) {
  const params = useSearchParams()
  const id = tab ? params.get("booking") : null
  const row = rows?.find((booking) => booking.id === id)
  const [last, setLast] = useState<{ id: string; booking: BookingDto | null } | null>(null)

  // `rows` is new after every refresh, so a booking outside the list is read again too.
  useEffect(() => {
    if (!id) return
    // Kept, so the panel stays while a booking that left the list is read again.
    if (row) return setLast({ id, booking: row })
    let stale = false
    openBookingAction(id)
      .catch(() => null)
      .then((found) => !stale && setLast({ id, booking: found?.booking ?? null }))
    return () => {
      stale = true
    }
  }, [id, row, rows])

  const known = row ?? (last?.id === id ? last?.booking : undefined)

  return {
    id,
    /** Undefined while loading, null when it could not be loaded. */
    booking: known,
    hrefFor: (next: string) => withBooking(params, next, tab),
    select: (next: string | null) => window.history.pushState(null, "", withBooking(params, next, tab)),
  }
}
