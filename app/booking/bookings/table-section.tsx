import { countBookings, pendingBookings } from "@/components/shell/counts"
import { loadPage } from "@/lib/load-page"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { getBookingStats, getListBookings } from "@/lib/service"
import type {
  BookingDto,
  BookingSource,
  BookingStatsDto,
} from "@/lib/service/HsService"
import {
  asEnum,
  firstParam,
  pageQuery,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { primaryTimeZone } from "@/lib/locations"
import { BookingTable } from "./booking-table"
import { BOOKING_SOURCE_VALUES } from "./booking-status"
import { bookingListView } from "./list-view"
import { bookingLookups } from "./lookups"

export async function BookingTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)

  const source = asEnum<BookingSource>(firstParam(params.source), BOOKING_SOURCE_VALUES)
  const resourceId = firstParam(params.resourceId)
  const to = firstParam(params.to)
  // #87 (O-01): when the request came in, not when the room is used.
  const createdFrom = firstParam(params.createdFrom)
  const createdTo = firstParam(params.createdTo)

  const waiting = await pendingBookings()
  const now = new Date()
  const { tab, status, sort, from } = bookingListView(params, waiting, now)
  const ahead = bookingListView({ ...params, status: "upcoming" }, waiting, now)
  const filters = { q, source, resourceId, to, createdFrom, createdTo }

  const [{ results, total }, stats, upcomingElsewhere, lookups, timeZone] = await Promise.all([
    loadPage<BookingDto>(
      "bookings",
      getListBookings({ ...filters, limit, offset, sort, status, from }),
    ),
    // The dates in the URL, not the ones a tab adds: the counts describe every tab.
    // Asked anew each time, unlike in Reports: a booking from the website must count at once.
    loadOrNull("booking counts", getBookingStats({ ...filters, from: firstParam(params.from) }) as Promise<BookingStatsDto>),
    // The stats count by status only. On its own tab the list already has the number.
    tab === "upcoming" ? null : countBookings({ ...filters, status: ahead.status, from: ahead.from }),
    // Only bookable rooms: a booking of a retired one stays in the list, it is
    // just no longer a filter. The create dialog wants the same list.
    bookingLookups(),
    // Rows may span locations; the first location's zone is the page's.
    primaryTimeZone(),
  ])

  return (
    <BookingTable
      data={results}
      totalCount={total}
      resources={lookups.resources}
      members={lookups.members}
      companies={lookups.companies}
      timeZone={timeZone}
      stats={stats}
      tab={tab}
      upcoming={tab === "upcoming" ? (results && total) : upcomingElsewhere}
      activeSource={source}
      activeResourceId={resourceId}
      activeFrom={firstParam(params.from)}
      activeTo={to}
      activeCreatedFrom={createdFrom}
      activeCreatedTo={createdTo}
    />
  )
}
