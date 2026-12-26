import { asEnum, firstParam } from "@/lib/search-params"
import type { BookingStatus } from "@/lib/service/HsService"
import { BOOKING_STATUS_VALUES } from "./booking-status"

/** The tabs of the Bookings page: every status, what is coming up, and all of them. */
export type BookingTab = BookingStatus | "upcoming" | "all"

const TABS: BookingTab[] = [...BOOKING_STATUS_VALUES, "upcoming", "all"]
const FILTERS = ["name", "resourceId", "source", "from", "to", "createdFrom", "createdTo"]

/**
 * Which bookings the page shows. Without a tab in the URL it opens on the
 * requests waiting for an answer, or on what is coming up when there are none.
 * Links from before this rule filter without naming a status and meant all of
 * them, so they still do. `waiting` is null when it could not be counted.
 */
export function bookingListView(
  params: Record<string, string | string[] | undefined>,
  waiting: number | null,
  now: Date,
): { tab: BookingTab; status?: BookingStatus; sort: "ASC" | "DESC"; from?: string } {
  const tab =
    asEnum<BookingTab>(firstParam(params.status), TABS) ??
    (FILTERS.some((key) => firstParam(params[key])) ? "all" : waiting === 0 ? "upcoming" : "pending")
  const from = firstParam(params.from) || undefined

  if (tab === "upcoming") {
    const later = from !== undefined && Date.parse(from) > now.getTime()
    return { tab, status: "confirmed", sort: "ASC", from: later ? from : now.toISOString() }
  }
  return {
    tab,
    status: tab === "all" ? undefined : tab,
    // The request whose start is nearest needs its answer first.
    sort: tab === "pending" ? "ASC" : "DESC",
    from,
  }
}
