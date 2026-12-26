import { Suspense } from "react"
import { AddBookingButton } from "./add-booking-button"
import { TableSkeleton } from "@/components/table-skeleton"
import { BookingTableSection } from "./table-section"
import { ViewToggle } from "./view-toggle"
import { BookingCalendarSection } from "./calendar-section"
import { CalendarSkeleton } from "@/components/booking/calendar/calendar-skeleton"
import { firstParam } from "@/lib/search-params"
import { primaryTimeZone } from "@/lib/locations"
import { bookingLookups } from "./lookups"
import { BookingsToAnswer } from "@/components/shell/counts"
import { ListHeader } from "@/components/list-page"

export default async function BookingsPage({
    searchParams,
}: Readonly<{ searchParams?: Promise<Record<string, string | string[] | undefined>> }>) {
    const resolvedSearchParams = await searchParams
    const isCalendar = firstParam(resolvedSearchParams?.view) === "calendar"
    const [timeZone, lookups] = await Promise.all([primaryTimeZone(), bookingLookups()])

    return (
        <div className="w-full pt-6 pb-8">
            <ListHeader title="Bookings" light={<Suspense fallback={null}><BookingsToAnswer /></Suspense>}>
                <ViewToggle />
                <AddBookingButton timeZone={timeZone} lookups={lookups} />
            </ListHeader>
            {isCalendar ? (
                <Suspense fallback={<CalendarSkeleton />}>
                    <BookingCalendarSection searchParams={resolvedSearchParams} timeZone={timeZone} />
                </Suspense>
            ) : (
                <Suspense fallback={<TableSkeleton />}>
                    <BookingTableSection searchParams={resolvedSearchParams} />
                </Suspense>
            )}
        </div>
    )
}
