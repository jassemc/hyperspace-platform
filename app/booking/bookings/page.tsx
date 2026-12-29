import { Suspense } from "react"
import { AddBookingButton } from "./add-booking-button"
import { TableSkeleton } from "@/components/table-skeleton"
import { BookingTableSection } from "./table-section"
import { ListSearch } from "@/components/list-search"
import { bookingListView } from "./list-view"
import { BookingCalendarSection } from "./calendar-section"
import { CalendarSkeleton } from "@/components/booking/calendar/calendar-skeleton"
import { firstParam } from "@/lib/search-params"
import { primaryTimeZone } from "@/lib/locations"
import { bookingLookups } from "./lookups"
import { BookingsToAnswer, pendingBookings } from "@/components/shell/counts"
import { ListHeader } from "@/components/list-page"

export default async function BookingsPage({
    searchParams,
}: Readonly<{ searchParams?: Promise<Record<string, string | string[] | undefined>> }>) {
    const resolvedSearchParams = (await searchParams) ?? {}
    const isCalendar = firstParam(resolvedSearchParams.view) === "calendar"
    const [timeZone, lookups, waiting] = await Promise.all([primaryTimeZone(), bookingLookups(), pendingBookings()])

    return (
        <div className="w-full pt-6 pb-8">
            <ListHeader title="Bookings" light={<Suspense fallback={null}><BookingsToAnswer /></Suspense>}>
                {!isCalendar && (
                    <ListSearch
                        placeholder="Find a customer, guest, title or note"
                        recordParam="booking"
                        tab={bookingListView(resolvedSearchParams, waiting, new Date()).tab}
                        // On a phone the button goes under it when both do not fit.
                        className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none"
                    />
                )}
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
