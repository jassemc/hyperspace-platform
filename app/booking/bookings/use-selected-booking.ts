"use client"

import { useAddressRecord } from "@/components/beside/use-address-record"
import { openBookingAction } from "@/components/shell/actions"
import type { BookingDto } from "@/lib/service/HsService"

export const loadBooking = async (id: string) => (await openBookingAction(id))?.booking ?? null

/**
 * The booking named by `?booking=`. The calendar has no rows: it passes what it
 * was drawn from as `version`.
 */
export function useSelectedBooking(source: {
  rows: BookingDto[] | null
  tab?: string
  version?: unknown
  enabled: boolean
}) {
  return useAddressRecord<BookingDto>({ param: "booking", load: loadBooking, ...source })
}
