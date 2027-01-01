import { escalateAuthError } from "@/lib/auth/api-auth"
import { allLocations } from "@/lib/locations"
import { roomTypes } from "@/lib/room-types"
import { getBookingCalendar } from "@/lib/service"
import type { BookingCalendarDto } from "@/lib/service/HsService"
import { resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { CalendarFilters } from "@/components/booking/calendar/calendar-filters"
import { calendarState } from "@/components/booking/calendar/calendar-state"
import { CalendarViews } from "@/components/booking/calendar/calendar-views"
import { rangeFor, todayIn } from "@/components/booking/calendar/types"
import { ViewToggle } from "./view-toggle"

export async function BookingCalendarSection({
  searchParams,
  timeZone: primaryZone,
}: Readonly<{ searchParams?: SearchParamsInput; timeZone: string }>) {
  const [params, everyType, everyLocation] = await Promise.all([
    resolveSearchParams(searchParams),
    // Both kept: the open calendar is drawn again every minute.
    roomTypes(),
    allLocations(),
  ])
  // canBook is the flag, not bookingMode, which describes pricing.
  const types = (everyType ?? []).filter((type) => type.canBook)
  const locations = (everyLocation ?? []).filter((location) => location.active)

  const asked = calendarState(params, todayIn(primaryZone))
  // The API refuses rooms of two locations at once, so the first one opens. A
  // room picked in the list names its location by itself.
  const locationId =
    asked.locationId ?? (locations.length > 1 && !asked.resourceId ? locations[0].id : undefined)
  const timeZone = locations.find(({ id }) => id === locationId)?.timezone ?? primaryZone
  const state = { ...calendarState(params, todayIn(timeZone)), locationId }

  const filters = (
    <CalendarFilters types={types} typeId={state.resourceTypeId} locations={locations} locationId={locationId}>
      <ViewToggle />
    </CalendarFilters>
  )

  let calendar: BookingCalendarDto
  try {
    // Bounded in the location's zone, not the reader's.
    calendar = (await getBookingCalendar({
      ...rangeFor(state, timeZone),
      resourceTypeId: state.resourceTypeId,
      resourceIds: state.resourceId,
      locationId,
    })) as BookingCalendarDto
  } catch (cause) {
    escalateAuthError(cause)
    console.warn("Failed to load booking calendar", cause)
    const type = (cause as { error?: { type?: string } })?.error?.type
    return (
      <>
        {filters}
        <p className="mx-4 rounded-xl bg-accent p-6 text-destructive">
          {type === "mixed_location_calendar"
            ? "These rooms are in more than one location. Choose a location to see its calendar."
            : "Could not load the calendar. Reload to try again."}
        </p>
      </>
    )
  }

  return (
    <>
      {filters}
      <CalendarViews
        // Without rooms the API answers in UTC, which is nobody's day.
        calendar={calendar.resources.length > 0 ? calendar : { ...calendar, timezone: timeZone }}
        state={state}
        renderedAt={Date.now()}
      />
    </>
  )
}
