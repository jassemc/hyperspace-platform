"use client"

import { useEffect, useState } from "react"
import type { CoverableBookingDto } from "@/lib/service/HsService"
import { coverableBookingsAction, type SaleTerms } from "./actions"

/** Dates and ticks change in quick steps; ask once they pause. */
const PAUSE_MS = 300

/** The confirmed bookings the plan about to be sold could pay for. Pass null while the sale is not complete. */
export function useCreditBookings(terms: SaleTerms | null) {
  // Kept while the terms change, so a booking taken out never comes back ticked.
  const [leftOut, setLeftOut] = useState<string[]>([])
  const termsKey = JSON.stringify(terms)
  const key = JSON.stringify([termsKey, leftOut])
  const [answer, setAnswer] = useState<{ key: string; termsKey: string; bookings: CoverableBookingDto[] | null } | null>(null)

  useEffect(() => {
    const asked = JSON.parse(termsKey) as SaleTerms | null
    if (!asked) return
    let cancelled = false
    const timer = setTimeout(() => {
      coverableBookingsAction(asked, leftOut)
        .catch(() => null)
        .then((bookings) => !cancelled && setAnswer({ key, termsKey, bookings }))
    }, PAUSE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [key, termsKey, leftOut])

  // A tick keeps the list in place; another plan or day starts a new one.
  const current = terms && answer?.termsKey === termsKey ? answer : null
  return {
    bookings: current?.bookings ?? [],
    failed: current !== null && current.bookings === null,
    checking: terms !== null && current === null,
    leftOut,
    setLeftOut,
  }
}
