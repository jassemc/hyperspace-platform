import { getBookingCalendar, getListBookings } from "@/lib/service"
import type { BookingCalendarDto, BookingDto } from "@/lib/service/HsService"
import { rangeFor } from "@/components/booking/calendar/types"
import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday } from "@/lib/format"
import { primaryLocation } from "@/lib/locations"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { buildBoard, orderRequests } from "./board"
import { RoomsBoard } from "./rooms-board"

export async function RoomsToday() {
  const location = await primaryLocation()
  const timeZone = location?.timezone ?? DEFAULT_TIMEZONE
  const date = businessToday(timeZone)

  const [calendar, requests] = await Promise.all([
    loadOrNull(
      "today's rooms",
      getBookingCalendar({
        ...rangeFor({ view: "day", date }, timeZone),
        locationId: location?.id,
      }) as Promise<BookingCalendarDto>,
    ),
    loadOrNull(
      "booking requests",
      allPages<BookingDto>((page) =>
        getListBookings({ ...page, sort: "ASC", sortBy: "startsAt", status: "pending" }),
      ),
    ),
  ])

  return (
    <RoomsBoard
      date={date}
      timeZone={timeZone}
      board={calendar && buildBoard(calendar, date)}
      requests={requests && orderRequests(requests)}
      renderedAt={Date.now()}
    />
  )
}
