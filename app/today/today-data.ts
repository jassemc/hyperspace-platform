import { cache } from "react"
import { rangeFor } from "@/components/booking/calendar/types"
import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday } from "@/lib/format"
import { primaryLocation } from "@/lib/locations"
import { getBookingCalendar, getExpectedToday, getListBookings, getListCheckins, getOccupancy, getWaiting } from "@/lib/service"
import type { BookingCalendarDto, BookingDto, ExpectedTodayDto, OccupancyBucketDto, WaitingDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"

// What more than one part of Today reads: asked once per page load.

export const loadDay = cache(async () => {
  const location = await primaryLocation()
  const timeZone = location?.timezone ?? DEFAULT_TIMEZONE
  return { location, timeZone, date: businessToday(timeZone) }
})

export const loadCalendar = cache(async () => {
  const { location, timeZone, date } = await loadDay()
  return loadOrNull(
    "today's rooms",
    getBookingCalendar({ ...rangeFor({ view: "day", date }, timeZone), locationId: location?.id }) as Promise<BookingCalendarDto>,
  )
})

export const loadRequests = cache(() =>
  loadOrNull(
    "booking requests",
    allPages<BookingDto>((page) => getListBookings({ ...page, sort: "ASC", sortBy: "startsAt", status: "pending" })),
  ),
)

export const loadOpenCheckins = cache(() =>
  loadOrNull("check-ins", getListCheckins({ limit: 100, offset: 0, sort: "DESC", open: true })),
)

export const loadOccupancy = cache(async () => {
  const { location, timeZone, date } = await loadDay()
  // Documented as one hour, but it answers with all of them, oldest first.
  return loadOrNull(
    "people by hour",
    getOccupancy({ ...rangeFor({ view: "day", date }, timeZone), granularity: "hour", locationId: location?.id }) as Promise<unknown> as Promise<
      OccupancyBucketDto[]
    >,
  )
})

export const loadExpected = cache(async () => {
  const { date } = await loadDay()
  return loadOrNull("people expected", getExpectedToday({ date }) as Promise<ExpectedTodayDto>)
})

export const loadWaiting = cache(() => loadOrNull("what is waiting", getWaiting() as Promise<WaitingDto>))
