import { pendingBookings } from "@/components/shell/counts"
import { loadPage } from "@/lib/load-page"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { getBookingCounts, getListBookings } from "@/lib/service"
import type {
  BookingDto,
  BookingSource,
  ListCountsDto,
} from "@/lib/service/HsService"
import {
  asEnum,
  firstParam,
  pageQuery,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { primaryTimeZone } from "@/lib/locations"
import { roomNames } from "@/lib/room-names"
import { BookingTable } from "./booking-table"
import { BOOKING_SOURCE_VALUES } from "./booking-status"
import { bookingListView } from "./list-view"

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
  const { tab, status, sort, from } = bookingListView(params, waiting, new Date())
  const filters = { q, source, resourceId, to, createdFrom, createdTo }

  const [{ results, total }, counts, rooms, timeZone] = await Promise.all([
    loadPage<BookingDto>(
      "bookings",
      getListBookings({ ...filters, limit, offset, sort, status, from }),
    ),
    // The dates in the URL, not the ones a tab adds: the counts describe every tab.
    // Asked anew each time, unlike in Reports: a booking from the website must count at once.
    loadOrNull("booking counts", getBookingCounts({ ...filters, from: firstParam(params.from) }) as Promise<ListCountsDto>),
    // Only bookable rooms: a booking of a retired one stays in the list, it is
    // just no longer a filter.
    roomNames(),
    // Rows may span locations; the first location's zone is the page's.
    primaryTimeZone(),
  ])

  return (
    <BookingTable
      data={results}
      totalCount={total}
      rooms={rooms ?? []}
      timeZone={timeZone}
      counts={counts}
      tab={tab}
      activeSource={source}
      activeResourceId={resourceId}
      activeFrom={firstParam(params.from)}
      activeTo={to}
      activeCreatedFrom={createdFrom}
      activeCreatedTo={createdTo}
    />
  )
}
